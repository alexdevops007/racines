import express from "express";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";
import multer from "multer";
import sharp from "sharp";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { publicTree, validateParentLink, validateSupplementaryIntroduction, validateTwinLink, validateUnion } from "@racines/domain";
import { clean, familyRows, withFamilyLock } from "./db.js";
import {
  COOKIE_NAME,
  digest,
  token,
  hashPassword,
  verifyPassword,
  publicUser,
  createSession,
  requireSession,
  csrfGuard,
  originGuard,
} from "./security.js";
import {
  loginSchema,
  acceptSchema,
  personSchema,
  personDefaults,
  familySchema,
  parentSchema,
  twinLinkSchema,
  supplementaryIntroductionSchema,
  unionSchema,
  storySchema,
  mediaSchema,
  invitationSchema,
  platformFamilySchema,
  role,
  validateLifeDates,
} from "./validation.js";
import { createStorage } from "./storage.js";

const fail = (status, code, message) =>
  Object.assign(new Error(message), { status, code });
const notFound = () =>
  fail(404, "NOT_FOUND", "Cet élément est introuvable ou inaccessible.");
const now = () => new Date().toISOString();
const previewImage = (buffer) =>
  sharp(buffer)
    .resize(640, 640, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 80 })
    .toBuffer();
const slugify = (value) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 70) || "famille";
const graphValidation = (fn) => {
  try {
    fn();
  } catch (error) {
    throw fail(422, "INVALID_RELATIONSHIP", error.message);
  }
};

export function createApp({
  db,
  config,
  storage = createStorage(config),
  rateLimits = true,
}) {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", config.trustProxy);
  app.use(helmet());
  app.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  app.use(express.json({ limit: "128kb" }));
  app.use(cookieParser());
  app.use(originGuard(config));
  app.get("/api/health", async (req, res) => {
    await db.command({ ping: 1 });
    res.json({ status: "ok" });
  });
  // Nitro adds X-Forwarded-For in local development. Keep Express on the
  // socket IP there so a caller cannot choose its rate-limit key. Production
  // keeps this validation enabled to catch a missing TRUST_PROXY setting.
  const rateLimitValidation = {
    xForwardedForHeader: config.production || config.trustProxy !== false,
  };
  if (rateLimits)
    app.use(
      "/api",
      rateLimit({
        windowMs: 60000,
        limit: 300,
        standardHeaders: "draft-8",
        legacyHeaders: false,
        validate: rateLimitValidation,
        message: {
          error: {
            code: "RATE_LIMITED",
            message: "Trop de requêtes. Réessayez dans une minute.",
          },
        },
      }),
    );
  const authLimit = rateLimits
    ? rateLimit({
        windowMs: 15 * 60000,
        limit: 20,
        skipSuccessfulRequests: true,
        standardHeaders: "draft-8",
        legacyHeaders: false,
        validate: rateLimitValidation,
        message: {
          error: {
            code: "AUTH_RATE_LIMITED",
            message: "Trop de tentatives. Réessayez dans 15 minutes.",
          },
        },
      })
    : (req, res, next) => next();
  const dummyHash = hashPassword(randomUUID());

  async function uniquePublicSlug(name) {
    const base = slugify(name);
    let candidate = base;
    for (
      let suffix = 2;
      await db.collection("families").findOne({ publicSlug: candidate });
      suffix++
    )
      candidate = `${base.slice(0, 70 - String(suffix).length)}-${suffix}`;
    return candidate;
  }

  async function issueInvitation({ familyId, email, role, createdBy }) {
    const user = await db.collection("users").findOne({ email });
    if (user?.isPlatformAdmin || (user && user.familyId !== familyId))
      throw fail(
        409,
        "FAMILY_ACCESS_CONFLICT",
        "Cette adresse appartient déjà à un autre périmètre d’administration.",
      );
    if (
      user &&
      (await db
        .collection("memberships")
        .findOne({ familyId, userId: user.id }))
    )
      throw fail(
        409,
        "ALREADY_MEMBER",
        "Cette personne dispose déjà d’un accès à cette famille.",
      );
    const raw = token();
    const invitation = {
      id: randomUUID(),
      familyId,
      email,
      role,
      expiresAt: new Date(Date.now() + 72 * 3600000),
      createdAt: now(),
      createdBy,
      usedAt: null,
      tokenHash: digest(raw),
    };
    await db
      .collection("invitations")
      .deleteMany({ familyId, email, usedAt: null });
    await db.collection("invitations").insertOne(invitation);
    return { invitation, raw };
  }

  app.get("/api/public/families/:slug", async (req, res) => {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(req.params.slug))
      throw notFound();
    const family = await db.collection("families").findOne(
      { publicSlug: req.params.slug, isPublic: true },
      { projection: { id: 1, name: 1, description: 1, publicSlug: 1, rootPersonId: 1, isPublic: 1 } },
    );
    if (!family) throw notFound();
    const [persons, unions, parentLinks, twinLinks, supplementaryIntroductions] = await Promise.all([
      db.collection("persons")
        .find(
          { familyId: family.id, isPublic: true },
          { projection: { id: 1, familyId: 1, firstName: 1, lastName: 1, gender: 1, birthDate: 1, deathDate: 1, isPublic: 1 } },
        )
        .toArray(),
      db.collection("unions").find({ familyId: family.id }).toArray(),
      db.collection("parentLinks").find({ familyId: family.id }).toArray(),
      db.collection("twinLinks").find({ familyId: family.id }).toArray(),
      db.collection("supplementaryIntroductions").find({ familyId: family.id }).toArray(),
    ]);
    res.json(publicTree(family, { persons, unions, parentLinks, twinLinks, supplementaryIntroductions }));
  });

  app.post("/api/auth/login", authLimit, async (req, res) => {
    const body = loginSchema.parse(req.body);
    const user = await db
      .collection("users")
      .findOne({ email: body.email, disabled: { $ne: true } });
    if (
      !(await verifyPassword(
        body.password,
        user?.passwordHash || (await dummyHash),
      )) ||
      !user
    )
      throw fail(
        401,
        "INVALID_CREDENTIALS",
        "Adresse e-mail ou mot de passe incorrect.",
      );
    const oldToken = req.cookies[COOKIE_NAME];
    if (oldToken)
      await db
        .collection("sessions")
        .deleteOne({ tokenHash: digest(oldToken) });
    await sendSession(req, res, user);
  });

  app.post("/api/auth/accept-invitation", authLimit, async (req, res) => {
    const body = acceptSchema.parse(req.body);
    const invitation = await db
      .collection("invitations")
      .findOne({
        tokenHash: digest(body.token),
        usedAt: null,
        expiresAt: { $gt: new Date() },
      });
    if (!invitation)
      throw fail(
        410,
        "INVITATION_EXPIRED",
        "Cette invitation est expirée, déjà utilisée ou invalide.",
      );
    let user = await db
      .collection("users")
      .findOne({ email: invitation.email });
    if (user?.isPlatformAdmin)
      throw fail(
        409,
        "ACCOUNT_SCOPE_CONFLICT",
        "Le compte d’administration centrale ne peut pas devenir membre d’une famille.",
      );
    if (user && !user.isPlatformAdmin && user.familyId !== invitation.familyId)
      throw fail(
        409,
        "FAMILY_ACCESS_CONFLICT",
        "Ce compte ne peut pas accepter cette invitation. Contactez l’administrateur central.",
      );
    // An administrator who creates an invitation must never be able to reset an existing account.
    if (
      user &&
      (user.disabled ||
        !(await verifyPassword(body.password, user.passwordHash)))
    )
      throw fail(
        401,
        "EXISTING_ACCOUNT",
        "Cette adresse possède déjà un compte. Utilisez son mot de passe actuel.",
      );
    const claimed = await db
      .collection("invitations")
      .findOneAndUpdate(
        { id: invitation.id, usedAt: null, expiresAt: { $gt: new Date() } },
        { $set: { usedAt: new Date() } },
        { returnDocument: "after" },
      );
    if (!claimed)
      throw fail(
        410,
        "INVITATION_EXPIRED",
        "Cette invitation a déjà été utilisée.",
      );
    if (!user) {
      user = {
        id: randomUUID(),
        name: body.name,
        email: invitation.email,
        passwordHash: await hashPassword(body.password),
        familyId: invitation.familyId,
        isPlatformAdmin: false,
        createdAt: now(),
      };
      await db.collection("users").insertOne(user);
    }
    await db
      .collection("memberships")
      .updateOne(
        { familyId: invitation.familyId, userId: user.id },
        {
          $setOnInsert: {
            id: randomUUID(),
            familyId: invitation.familyId,
            userId: user.id,
            role: invitation.role,
            createdAt: now(),
          },
        },
        { upsert: true },
      );
    await db
      .collection("audit")
      .insertOne({
        id: randomUUID(),
        familyId: invitation.familyId,
        actorId: user.id,
        actorName: user.name,
        action: "invitation.accepted",
        resourceType: "membership",
        resourceId: user.id,
        createdAt: now(),
      });
    await sendSession(req, res.status(201), user);
  });

  app.use("/api", requireSession(db), csrfGuard);
  app.get("/api/auth/session", (req, res) =>
    res.json({ user: publicUser(req.user), csrfToken: req.session.csrfToken }),
  );
  app.post("/api/auth/logout", async (req, res) => {
    await db.collection("sessions").deleteOne({ id: req.session.id });
    res.clearCookie(COOKIE_NAME, {
      path: "/api",
      httpOnly: true,
      secure: config.secureCookies,
      sameSite: "lax",
    });
    res.json({ ok: true });
  });
  const platformAdminOnly = (req, res, next) => {
    if (!req.user.isPlatformAdmin)
      throw fail(
        403,
        "FORBIDDEN",
        "Cette action est réservée à l’administration centrale.",
      );
    next();
  };
  async function platformDirectory() {
    const families = await db
      .collection("families")
      .find({}, {
        projection: { id: 1, name: 1, publicSlug: 1, isPublic: 1, createdAt: 1, updatedAt: 1 },
      })
      .sort({ createdAt: 1 })
      .toArray();
    if (!families.length) return [];
    const memberships = await db.collection("memberships")
      .find({ familyId: { $in: families.map((family) => family.id) } })
      .toArray();
    const userIds = [...new Set(memberships.map((item) => item.userId))];
    const platformUsers = await db.collection("users")
      .find({ id: { $in: userIds }, isPlatformAdmin: true }, { projection: { id: 1 } })
      .toArray();
    const platformUserIds = new Set(platformUsers.map((user) => user.id));
    const counts = new Map();
    for (const item of memberships) {
      if (platformUserIds.has(item.userId)) continue;
      const count = counts.get(item.familyId) || { memberCount: 0, adminCount: 0 };
      count.memberCount++;
      if (item.role === "admin") count.adminCount++;
      counts.set(item.familyId, count);
    }
    return families.map((family) => ({
      id: family.id,
      name: family.name,
      publicSlug: family.publicSlug || "",
      isPublic: family.isPublic === true,
      createdAt: family.createdAt,
      updatedAt: family.updatedAt,
      ...(counts.get(family.id) || { memberCount: 0, adminCount: 0 }),
    }));
  }
  app.get("/api/platform/families", platformAdminOnly, async (req, res) => {
    res.json({ families: await platformDirectory() });
  });
  app.post("/api/platform/families", platformAdminOnly, async (req, res) => {
    const input = platformFamilySchema.parse(req.body);
    const family = {
      id: randomUUID(),
      name: input.name,
      description: "",
      history: "",
      accent: "#6D5BD0",
      rootPersonId: "",
      isPublic: false,
      publicSlug: await uniquePublicSlug(input.name),
      createdAt: now(),
      updatedAt: now(),
    };
    await db.collection("families").insertOne(family);
    let issued;
    try {
      issued = await issueInvitation({
        familyId: family.id,
        email: input.adminEmail,
        role: "admin",
        createdBy: req.user.id,
      });
    } catch (error) {
      await db.collection("families").deleteOne({ id: family.id });
      throw error;
    }
    res.status(201).json({
      family: clean(family),
      invitation: {
        id: issued.invitation.id,
        email: issued.invitation.email,
        role: issued.invitation.role,
        expiresAt: issued.invitation.expiresAt,
      },
      token: issued.raw,
    });
  });
  app.post(
    "/api/platform/families/:fid/admin-invitations",
    platformAdminOnly,
    async (req, res) => {
      const family = await db
        .collection("families")
        .findOne({ id: req.params.fid });
      if (!family) throw notFound();
      const input = invitationSchema.parse({
        email: req.body?.email,
        role: "admin",
      });
      const issued = await issueInvitation({
        familyId: family.id,
        email: input.email,
        role: "admin",
        createdBy: req.user.id,
      });
      res.status(201).json({
        invitation: {
          id: issued.invitation.id,
          email: issued.invitation.email,
          role: issued.invitation.role,
          expiresAt: issued.invitation.expiresAt,
        },
        token: issued.raw,
      });
    },
  );
  async function authorizedFamily(user, familyId = user.familyId) {
    if (
      !familyId || !/^[A-Za-z0-9_-]{1,100}$/.test(familyId) ||
      user.isPlatformAdmin || user.familyId !== familyId
    ) return null;
    const [membership, record] = await Promise.all([
      db.collection("memberships").findOne({ familyId, userId: user.id }),
      db.collection("families").findOne({ id: familyId }),
    ]);
    return membership && record ? { record, role: membership.role } : null;
  }
  app.get("/api/families", async (req, res) => {
    const access = await authorizedFamily(req.user);
    res.json({
      families: access ? [{ ...clean(access.record), role: access.role }] : [],
    });
  });

  async function workspaceFor(user) {
    if (user.isPlatformAdmin) {
      return { families: [], platformFamilies: await platformDirectory(), tree: null };
    }
    const access = await authorizedFamily(user);
    return {
      families: access ? [{ ...clean(access.record), role: access.role }] : [],
      platformFamilies: [],
      tree: access ? await graph(access.record.id) : null,
    };
  }
  async function sendSession(req, res, user) {
    const workspace = req.query.workspace === "1" ? await workspaceFor(user) : {};
    const session = await createSession(db, res, user, config);
    res.json({ ...session, ...workspace });
  }
  app.get("/api/workspace", async (req, res) => {
    res.json({
      user: publicUser(req.user),
      csrfToken: req.session.csrfToken,
      ...await workspaceFor(req.user),
    });
  });

  const family = express.Router({ mergeParams: true });
  app.use("/api/families/:fid", family);
  family.use(async (req, res, next) => {
    const familyId = req.params.fid;
    if (!/^[A-Za-z0-9_-]{1,100}$/.test(familyId)) throw notFound();
    const access = await authorizedFamily(req.user, familyId);
    if (!access) throw notFound();
    req.family = access.record;
    req.familyRole = access.role;
    next();
  });
  const canEdit = (req, res, next) => {
    if (!["admin", "editor"].includes(req.familyRole))
      throw fail(
        403,
        "FORBIDDEN",
        "Votre accès permet uniquement la consultation.",
      );
    next();
  };
  const canAdmin = (req, res, next) => {
    if (req.familyRole !== "admin")
      throw fail(
        403,
        "FORBIDDEN",
        "Cette action est réservée aux administrateurs de la famille.",
      );
    next();
  };
  const record = async (collection, req, id = req.params.id) => {
    const found = await db
      .collection(collection)
      .findOne({ familyId: req.params.fid, id });
    if (!found) throw notFound();
    return found;
  };
  const graph = async (familyId) => {
    const [persons, unions, parentLinks, twinLinks, supplementaryIntroductions] = await Promise.all(
      ["persons", "unions", "parentLinks", "twinLinks", "supplementaryIntroductions"].map((name) =>
        familyRows(db, name, familyId),
      ),
    );
    return { persons, unions, parentLinks, twinLinks, supplementaryIntroductions };
  };
  const audit = (req, action, resourceType, resourceId) =>
    db
      .collection("audit")
      .insertOne({
        id: randomUUID(),
        familyId: req.params.fid,
        actorId: req.user.id,
        actorName: req.user.name,
        action,
        resourceType,
        resourceId,
        createdAt: now(),
      });
  const checkPhoto = async (req, photoId) => {
    if (
      photoId &&
      !(await db
        .collection("media")
        .findOne({ familyId: req.params.fid, id: photoId }))
    )
      throw notFound();
  };

  family.patch("/", canAdmin, async (req, res) =>
    withFamilyLock(db, req.params.fid, async () => {
      const { publicPersonIds, ...data } = familySchema.parse(req.body);
      if (data.rootPersonId) await record("persons", req, data.rootPersonId);
      if (data.isPublic && !data.publicSlug && !req.family.publicSlug)
        data.publicSlug = await uniquePublicSlug(data.name || req.family.name);
      if (publicPersonIds) {
        const familyId = req.params.fid;
        const people = db.collection("persons");
        const selection = new Set(publicPersonIds);
        const current = await people.find(
          { familyId }, { projection: { id: 1, isPublic: 1 } },
        ).toArray();
        const known = new Set(current.map(person => person.id));
        if (publicPersonIds.some(id => !known.has(id))) throw notFound();
        // Remove visibility before adding it, and only update changed records.
        for (const isPublic of [false, true]) {
          const changed = current.filter(person =>
            selection.has(person.id) === isPublic && (person.isPublic === true) !== isPublic,
          ).map(person => person.id);
          if (changed.length) await people.updateMany(
            { familyId, id: { $in: changed } },
            { $set: { isPublic, updatedAt: now() } },
          );
        }
      }
      await db
        .collection("families")
        .updateOne(
          { id: req.params.fid },
          { $set: { ...data, updatedAt: now() } },
        );
      await audit(req, "family.updated", "family", req.params.fid);
      res.json({
        family: clean(
          await db.collection("families").findOne({ id: req.params.fid }),
        ),
      });
    }),
  );
  family.get("/tree", async (req, res) =>
    res.json(await graph(req.params.fid)),
  );

  family.post("/persons", canEdit, async (req, res) =>
    withFamilyLock(db, req.params.fid, async () => {
      const input = personSchema.parse(req.body);
      if (input.isPublic !== undefined && req.familyRole !== "admin")
        throw fail(
          403,
          "FORBIDDEN",
          "Seul un administrateur familial peut publier une personne.",
        );
      validateLifeDates(input);
      await checkPhoto(req, input.photoId);
      const person = {
        ...personDefaults,
        ...input,
        id: randomUUID(),
        familyId: req.params.fid,
        createdAt: now(),
        updatedAt: now(),
      };
      await db.collection("persons").insertOne(person);
      await db
        .collection("families")
        .updateOne(
          { id: req.params.fid, rootPersonId: { $in: ["", null] } },
          { $set: { rootPersonId: person.id } },
        );
      await audit(req, "person.created", "person", person.id);
      res.status(201).json({ person: clean(person) });
    }),
  );
  family.patch("/persons/:id", canEdit, async (req, res) =>
    withFamilyLock(db, req.params.fid, async () => {
      const existing = await record("persons", req);
      const input = personSchema.partial().parse(req.body);
      if (input.isPublic !== undefined && req.familyRole !== "admin")
        throw fail(
          403,
          "FORBIDDEN",
          "Seul un administrateur familial peut publier une personne.",
        );
      const next = { ...existing, ...input, updatedAt: now() };
      validateLifeDates(next);
      await checkPhoto(req, input.photoId);
      if (next.birthDate !== existing.birthDate || next.deathDate !== existing.deathDate) {
        const data = await graph(req.params.fid);
        data.persons = data.persons.map((person) =>
          person.id === next.id ? next : person,
        );
        for (const link of data.parentLinks.filter(
          (link) => link.parentId === next.id || link.childId === next.id,
        ))
          graphValidation(() => validateParentLink(data, link));
        for (const union of data.unions.filter((union) =>
          union.partnerIds.includes(next.id),
        )) {
          const { role, introducedById, supplementNote, ...currentUnion } = union;
          graphValidation(() => validateUnion(
            { ...data, rootPersonId: req.family.rootPersonId },
            currentUnion,
          ));
        }
      }
      await db
        .collection("persons")
        .updateOne(
          { familyId: req.params.fid, id: existing.id },
          { $set: { ...input, updatedAt: next.updatedAt } },
        );
      await audit(req, "person.updated", "person", existing.id);
      res.json({ person: clean(next) });
    }),
  );
  family.delete("/persons/:id", canEdit, async (req, res) =>
    withFamilyLock(db, req.params.fid, async () => {
      const existing = await record("persons", req);
      const currentFamily = await db
        .collection("families")
        .findOne({ id: req.params.fid });
      if (currentFamily.rootPersonId === existing.id)
        throw fail(
          409,
          "ROOT_PERSON",
          "Choisissez d’abord une autre personne à la racine de cet arbre.",
        );
      await db
        .collection("parentLinks")
        .deleteMany({
          familyId: req.params.fid,
          $or: [{ parentId: existing.id }, { childId: existing.id }],
        });
      await db
        .collection("unions")
        .deleteMany({ familyId: req.params.fid, partnerIds: existing.id });
      await db
        .collection("twinLinks")
        .deleteMany({ familyId: req.params.fid, personIds: existing.id });
      await db.collection("supplementaryIntroductions").deleteMany({
        familyId: req.params.fid,
        $or: [
          { presentedPersonId: existing.id },
          { presenterPersonId: existing.id },
        ],
      });
      await db
        .collection("media")
        .updateMany(
          { familyId: req.params.fid, personId: existing.id },
          { $unset: { personId: "" } },
        );
      await db
        .collection("persons")
        .deleteOne({ familyId: req.params.fid, id: existing.id });
      await audit(req, "person.deleted", "person", existing.id);
      res.json({ ok: true });
    }),
  );

  family.post("/parent-links", canEdit, async (req, res) =>
    withFamilyLock(db, req.params.fid, async () => {
      const input = parentSchema.parse(req.body);
      await record("persons", req, input.parentId);
      await record("persons", req, input.childId);
      const parentLink = {
        ...input,
        familyId: req.params.fid,
        id: randomUUID(),
      };
      const data = await graph(req.params.fid);
      graphValidation(() => validateParentLink(data, parentLink));
      await db.collection("parentLinks").insertOne(parentLink);
      await audit(req, "parent-link.created", "parentLink", parentLink.id);
      res.status(201).json({ parentLink: clean(parentLink) });
    }),
  );
  family.patch("/parent-links/:id", canEdit, async (req, res) =>
    withFamilyLock(db, req.params.fid, async () => {
      const existing = await record("parentLinks", req);
      const input = parentSchema.partial().parse(req.body);
      const parentLink = { ...existing, ...input };
      await Promise.all([
        record("persons", req, parentLink.parentId),
        record("persons", req, parentLink.childId),
      ]);
      const data = await graph(req.params.fid);
      graphValidation(() => validateParentLink(data, parentLink));
      await db.collection("parentLinks").updateOne(
        { familyId: req.params.fid, id: existing.id },
        { $set: input },
      );
      await audit(req, "parent-link.updated", "parentLink", existing.id);
      res.json({ parentLink: clean(parentLink) });
    }),
  );
  family.delete("/parent-links/:id", canEdit, async (req, res) =>
    withFamilyLock(db, req.params.fid, async () => {
      await record("parentLinks", req);
      await db
        .collection("parentLinks")
        .deleteOne({ familyId: req.params.fid, id: req.params.id });
      await audit(req, "parent-link.deleted", "parentLink", req.params.id);
      res.json({ ok: true });
    }),
  );
  family.post("/twin-links", canEdit, async (req, res) =>
    withFamilyLock(db, req.params.fid, async () => {
      const input = twinLinkSchema.parse(req.body);
      await Promise.all(input.personIds.map(id => record("persons", req, id)));
      const twinLink = {
        ...input,
        familyId: req.params.fid,
        id: randomUUID(),
      };
      const data = await graph(req.params.fid);
      graphValidation(() => validateTwinLink(data, twinLink));
      await db.collection("twinLinks").insertOne(twinLink);
      await audit(req, "twin-link.created", "twinLink", twinLink.id);
      res.status(201).json({ twinLink: clean(twinLink) });
    }),
  );
  family.delete("/twin-links/:id", canEdit, async (req, res) =>
    withFamilyLock(db, req.params.fid, async () => {
      await record("twinLinks", req);
      await db
        .collection("twinLinks")
        .deleteOne({ familyId: req.params.fid, id: req.params.id });
      await audit(req, "twin-link.deleted", "twinLink", req.params.id);
      res.json({ ok: true });
    }),
  );
  family.post("/supplementary-introductions", canEdit, async (req, res) =>
    withFamilyLock(db, req.params.fid, async () => {
      const input = supplementaryIntroductionSchema.parse(req.body);
      await Promise.all([
        record("persons", req, input.presentedPersonId),
        record("persons", req, input.presenterPersonId),
      ]);
      const introduction = {
        ...input,
        familyId: req.params.fid,
        id: randomUUID(),
      };
      const data = await graph(req.params.fid);
      graphValidation(() => validateSupplementaryIntroduction(
        { ...data, rootPersonId: req.family.rootPersonId },
        introduction,
      ));
      await db.collection("supplementaryIntroductions").insertOne(introduction);
      await audit(req, "supplementary-introduction.created", "supplementaryIntroduction", introduction.id);
      res.status(201).json({ supplementaryIntroduction: clean(introduction) });
    }),
  );
  family.patch("/supplementary-introductions/:id", canEdit, async (req, res) =>
    withFamilyLock(db, req.params.fid, async () => {
      const existing = await record("supplementaryIntroductions", req);
      const input = supplementaryIntroductionSchema.partial().parse(req.body);
      const introduction = { ...existing, ...input };
      await Promise.all([
        record("persons", req, introduction.presentedPersonId),
        record("persons", req, introduction.presenterPersonId),
      ]);
      const data = await graph(req.params.fid);
      graphValidation(() => validateSupplementaryIntroduction(
        { ...data, rootPersonId: req.family.rootPersonId },
        introduction,
      ));
      await db.collection("supplementaryIntroductions").updateOne(
        { familyId: req.params.fid, id: existing.id },
        { $set: input },
      );
      await audit(req, "supplementary-introduction.updated", "supplementaryIntroduction", existing.id);
      res.json({ supplementaryIntroduction: clean(introduction) });
    }),
  );
  family.delete("/supplementary-introductions/:id", canEdit, async (req, res) =>
    withFamilyLock(db, req.params.fid, async () => {
      await record("supplementaryIntroductions", req);
      await db.collection("supplementaryIntroductions").deleteOne({
        familyId: req.params.fid,
        id: req.params.id,
      });
      await audit(req, "supplementary-introduction.deleted", "supplementaryIntroduction", req.params.id);
      res.json({ ok: true });
    }),
  );
  family.post("/unions", canEdit, async (req, res) =>
    withFamilyLock(db, req.params.fid, async () => {
      const input = unionSchema.parse(req.body);
      for (const id of input.partnerIds) await record("persons", req, id);
      if (input.startDate && input.endDate && input.endDate < input.startDate)
        throw fail(
          422,
          "INVALID_DATES",
          "La fin de l’union ne peut pas précéder son début.",
        );
      const union = {
        startDate: "",
        endDate: "",
        ...input,
        familyId: req.params.fid,
        id: randomUUID(),
      };
      const data = await graph(req.params.fid);
      graphValidation(() => validateUnion({ ...data, rootPersonId: req.family.rootPersonId }, union));
      await db.collection("unions").insertOne(union);
      await audit(req, "union.created", "union", union.id);
      res.status(201).json({ union: clean(union) });
    }),
  );
  family.patch("/unions/:id", canEdit, async (req, res) =>
    withFamilyLock(db, req.params.fid, async () => {
      const existing = await record("unions", req);
      const input = unionSchema.partial().parse(req.body);
      const union = { ...existing, ...input };
      await Promise.all(union.partnerIds.map(id => record("persons", req, id)));
      const data = await graph(req.params.fid);
      const { role, introducedById, supplementNote, ...currentUnion } = union;
      graphValidation(() => validateUnion({ ...data, rootPersonId: req.family.rootPersonId }, currentUnion));
      await db.collection("unions").updateOne(
        { familyId: req.params.fid, id: existing.id },
        { $set: input },
      );
      const rootId = req.family.rootPersonId;
      const previousRootPartner = existing.partnerIds.includes(rootId)
        ? existing.partnerIds.find((id) => id !== rootId)
        : "";
      const nextRootPartner = union.partnerIds.includes(rootId)
        ? union.partnerIds.find((id) => id !== rootId)
        : "";
      if (previousRootPartner && previousRootPartner !== nextRootPartner)
        await db.collection("supplementaryIntroductions").deleteMany({
          familyId: req.params.fid,
          $or: [
            { presentedPersonId: previousRootPartner },
            { presenterPersonId: previousRootPartner },
          ],
        });
      await audit(req, "union.updated", "union", existing.id);
      res.json({ union: clean(union) });
    }),
  );
  family.delete("/unions/:id", canEdit, async (req, res) =>
    withFamilyLock(db, req.params.fid, async () => {
      const existing = await record("unions", req);
      const rootId = req.family.rootPersonId;
      const rootPartnerId = existing.partnerIds.includes(rootId)
        ? existing.partnerIds.find((id) => id !== rootId)
        : "";
      await db
        .collection("unions")
        .deleteOne({ familyId: req.params.fid, id: req.params.id });
      if (rootPartnerId)
        await db.collection("supplementaryIntroductions").deleteMany({
          familyId: req.params.fid,
          $or: [
            { presentedPersonId: rootPartnerId },
            { presenterPersonId: rootPartnerId },
          ],
        });
      await audit(req, "union.deleted", "union", req.params.id);
      res.json({ ok: true });
    }),
  );

  family.get("/stories", async (req, res) =>
    res.json({
      stories: (
        await db
          .collection("stories")
          .find({ familyId: req.params.fid })
          .sort({ date: 1 })
          .toArray()
      ).map(clean),
    }),
  );
  family.post("/stories", canEdit, async (req, res) => {
    const input = storySchema.parse(req.body);
    await checkPhoto(req, input.photoId);
    const story = {
      date: "",
      ...input,
      id: randomUUID(),
      familyId: req.params.fid,
      createdAt: now(),
      updatedAt: now(),
    };
    await db.collection("stories").insertOne(story);
    await audit(req, "story.created", "story", story.id);
    res.status(201).json({ story: clean(story) });
  });
  family.patch("/stories/:id", canEdit, async (req, res) => {
    const existing = await record("stories", req);
    const input = storySchema.partial().parse(req.body);
    await checkPhoto(req, input.photoId);
    await db
      .collection("stories")
      .updateOne(
        { familyId: req.params.fid, id: existing.id },
        { $set: { ...input, updatedAt: now() } },
      );
    await audit(req, "story.updated", "story", existing.id);
    res.json({ story: clean(await record("stories", req)) });
  });
  family.delete("/stories/:id", canEdit, async (req, res) => {
    await record("stories", req);
    await db
      .collection("stories")
      .deleteOne({ familyId: req.params.fid, id: req.params.id });
    await audit(req, "story.deleted", "story", req.params.id);
    res.json({ ok: true });
  });

  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 8 * 1024 * 1024, files: 1, fields: 3, fieldSize: 4096 },
    fileFilter(req, file, callback) {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.mimetype))
        return callback(
          fail(415, "IMAGE_FORMAT", "Choisissez une image JPEG, PNG ou WebP."),
        );
      callback(null, true);
    },
  });
  family.get("/media", async (req, res) =>
    res.json({
      media: (
        await db
          .collection("media")
          .find({ familyId: req.params.fid })
          .sort({ createdAt: -1 })
          .toArray()
      ).map(clean),
    }),
  );
  family.post("/media", canEdit, upload.single("file"), async (req, res) => {
    if (!req.file)
      throw fail(422, "IMAGE_REQUIRED", "Choisissez une photo à importer.");
    const input = mediaSchema.parse(req.body);
    if (input.personId) await record("persons", req, input.personId);
    let buffer, thumbnail;
    try {
      const pipeline = sharp(req.file.buffer, {
        limitInputPixels: 40000000,
        animated: false,
        failOn: "warning",
      });
      const metadata = await pipeline.metadata();
      if (!["jpeg", "png", "webp"].includes(metadata.format))
        throw new Error("format");
      buffer = await pipeline
        .rotate()
        .resize(1800, 1800, { fit: "inside", withoutEnlargement: true })
        .webp({ quality: 85 })
        .toBuffer();
      thumbnail = await previewImage(buffer);
    } catch {
      throw fail(
        422,
        "INVALID_IMAGE",
        "Cette image ne peut pas être décodée. Utilisez une photo JPEG, PNG ou WebP valide, de moins de 40 mégapixels.",
      );
    }
    const media = {
      id: randomUUID(),
      familyId: req.params.fid,
      title: input.title || "Souvenir de famille",
      caption: input.caption || "",
      ...(input.personId ? { personId: input.personId } : {}),
      contentType: "image/webp",
      size: buffer.length,
      createdAt: now(),
    };
    const objectKey = `families/${req.params.fid}/${media.id}.webp`;
    const thumbnailKey = `families/${req.params.fid}/${randomUUID()}.webp`;
    await storage.put(objectKey, buffer);
    try {
      await storage.put(thumbnailKey, thumbnail);
      await db.collection("media").insertOne({ ...media, objectKey, thumbnailKey });
    } catch (error) {
      await Promise.allSettled([storage.delete(objectKey), storage.delete(thumbnailKey)]);
      throw error;
    }
    if (input.personId)
      await db
        .collection("persons")
        .updateOne(
          { familyId: req.params.fid, id: input.personId },
          { $set: { photoId: media.id, updatedAt: now() } },
        );
    await audit(req, "media.uploaded", "media", media.id);
    res.status(201).json({ media });
  });
  family.get("/media/:id/content", async (req, res) => {
    const media = await record("media", req);
    let content;
    if (req.query.size === "thumb") {
      // Older uploads have no stored thumbnail. Resize their original on demand.
      if (media.thumbnailKey) {
        try {
          content = await storage.get(media.thumbnailKey);
        } catch {
          content = await previewImage(await storage.get(media.objectKey));
        }
      } else {
        content = await previewImage(await storage.get(media.objectKey));
      }
    } else {
      content = await storage.get(media.objectKey);
    }
    res.set({
      "Content-Type": "image/webp",
      "Content-Length": content.length.toString(),
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
      "Cross-Origin-Resource-Policy": "same-origin",
    });
    res.send(content);
  });
  family.delete("/media/:id", canEdit, async (req, res) => {
    const media = await record("media", req);
    if (media.thumbnailKey) await storage.delete(media.thumbnailKey);
    await storage.delete(media.objectKey);
    await db
      .collection("persons")
      .updateMany(
        { familyId: req.params.fid, photoId: media.id },
        { $unset: { photoId: "" } },
      );
    await db
      .collection("stories")
      .updateMany(
        { familyId: req.params.fid, photoId: media.id },
        { $unset: { photoId: "" } },
      );
    await db
      .collection("media")
      .deleteOne({ familyId: req.params.fid, id: media.id });
    await audit(req, "media.deleted", "media", media.id);
    res.json({ ok: true });
  });

  family.get("/members", canAdmin, async (req, res) => {
    const memberships = await familyRows(db, "memberships", req.params.fid);
    const users = await db
      .collection("users")
      .find(
        { id: { $in: memberships.map((item) => item.userId) } },
        { projection: { id: 1, name: 1, email: 1 } },
      )
      .toArray();
    const usersById = new Map(users.map(user => [user.id, user]));
    res.json({
      members: memberships.map((item) => ({
        ...item,
        name: usersById.get(item.userId)?.name || "Membre",
        email: usersById.get(item.userId)?.email || "",
      })),
    });
  });
  family.post("/invitations", canAdmin, async (req, res) => {
    const input = invitationSchema.parse(req.body);
    const issued = await issueInvitation({
      familyId: req.params.fid,
      email: input.email,
      role: input.role,
      createdBy: req.user.id,
    });
    await audit(
      req,
      "invitation.created",
      "invitation",
      issued.invitation.id,
    );
    res
      .status(201)
      .json({
        invitation: {
          id: issued.invitation.id,
          email: issued.invitation.email,
          role: issued.invitation.role,
          expiresAt: issued.invitation.expiresAt,
        },
        token: issued.raw,
      });
  });
  async function ensureNotLastAdmin(req, target) {
    if (
      target.role === "admin" &&
      (await db
        .collection("memberships")
        .countDocuments({ familyId: req.params.fid, role: "admin" })) <= 1
    )
      throw fail(
        409,
        "LAST_ADMIN",
        "Conservez au moins un administrateur dans cette famille.",
      );
  }
  family.patch("/members/:id", canAdmin, async (req, res) =>
    withFamilyLock(db, req.params.fid, async () => {
      const input = z.object({ role }).strict().parse(req.body);
      const target = await record("memberships", req);
      if (input.role !== "admin") await ensureNotLastAdmin(req, target);
      await db
        .collection("memberships")
        .updateOne(
          { familyId: req.params.fid, id: target.id },
          { $set: { role: input.role } },
        );
      await audit(req, "membership.updated", "membership", target.id);
      res.json({ membership: clean(await record("memberships", req)) });
    }),
  );
  family.delete("/members/:id", canAdmin, async (req, res) =>
    withFamilyLock(db, req.params.fid, async () => {
      const target = await record("memberships", req);
      await ensureNotLastAdmin(req, target);
      await db
        .collection("memberships")
        .deleteOne({ familyId: req.params.fid, id: target.id });
      await audit(req, "membership.revoked", "membership", target.id);
      res.json({ ok: true });
    }),
  );
  family.get("/audit", canAdmin, async (req, res) =>
    res.json({
      events: (
        await db
          .collection("audit")
          .find({ familyId: req.params.fid })
          .sort({ createdAt: -1 })
          .limit(100)
          .toArray()
      ).map(clean),
    }),
  );
  family.get("/export", canEdit, async (req, res) => {
    const [data, stories, media] = await Promise.all([
      graph(req.params.fid),
      familyRows(db, "stories", req.params.fid),
      familyRows(db, "media", req.params.fid),
    ]);
    res.set(
      "Content-Disposition",
      `attachment; filename="racines-${req.params.fid}.json"`,
    );
    res.json({
      format: "racines-export",
      version: 1,
      exportedAt: now(),
      family: clean(req.family),
      ...data,
      stories,
      media,
    });
  });

  app.use((req, res) =>
    res
      .status(404)
      .json({
        error: { code: "NOT_FOUND", message: "Ressource introuvable." },
      }),
  );
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error instanceof z.ZodError)
      return res.status(422).json({
        error: {
          code: "VALIDATION_ERROR",
          message: error.issues
            .map(
              (issue) =>
                `${issue.path.join(".") || "Formulaire"} : ${issue.message}`,
            )
            .slice(0, 5)
            .join(" · "),
        },
      });
    if (error instanceof multer.MulterError)
      return res
        .status(413)
        .json({
          error: {
            code: "UPLOAD_LIMIT",
            message:
              "Import limité à une image de 8 Mo, avec son titre et sa légende.",
          },
        });
    if (error.code === 11000)
      return res
        .status(409)
        .json({
          error: {
            code: "CONFLICT",
            message: "Cet élément existe déjà. Rechargez la page.",
          },
        });
    if (error.type === "entity.too.large")
      return res
        .status(413)
        .json({
          error: {
            code: "TOO_LARGE",
            message: "Le formulaire est trop volumineux.",
          },
        });
    if (error instanceof SyntaxError && "body" in error)
      return res
        .status(400)
        .json({
          error: {
            code: "INVALID_JSON",
            message: "Le format de la requête est invalide.",
          },
        });
    const status = Number(error.status) || 500;
    if (status >= 500)
      console.error(
        JSON.stringify({
          event: "request_error",
          method: req.method,
          route: req.route?.path || req.baseUrl || "api",
          name: error.name,
          code: typeof error.code === "string" ? error.code : undefined,
        }),
      );
    res
      .status(status)
      .json({
        error: {
          code: status >= 500 ? "SERVER_ERROR" : error.code || "REQUEST_ERROR",
          message:
            status >= 500
              ? "Le service est temporairement indisponible. Réessayez dans quelques instants."
              : error.message,
        },
      });
  });
  return app;
}
