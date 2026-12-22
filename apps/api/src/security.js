import {
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
  createHash,
  randomUUID,
} from "node:crypto";
import { promisify } from "node:util";
const scrypt = promisify(scryptCallback);
export const COOKIE_NAME = "racines_session";
export const digest = (value) =>
  createHash("sha256").update(value).digest("hex");
export const token = () => randomBytes(32).toString("base64url");

export async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const key = await scrypt(password, salt, 64, {
    N: 16384,
    r: 8,
    p: 1,
    maxmem: 64 * 1024 * 1024,
  });
  return `scrypt$${salt}$${key.toString("hex")}`;
}

export async function verifyPassword(password, encoded) {
  if (!encoded || typeof password !== "string" || password.length > 128)
    return false;
  const [algorithm, salt, hash] = encoded.split("$");
  if (algorithm !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "hex");
  const actual = await scrypt(password, salt, 64, {
    N: 16384,
    r: 8,
    p: 1,
    maxmem: 64 * 1024 * 1024,
  });
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export const publicUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  isPlatformAdmin: user.isPlatformAdmin === true,
});

export async function createSession(db, res, user, config) {
  const raw = token();
  const csrfToken = token();
  const expiresAt = new Date(Date.now() + config.sessionDays * 86400000);
  await db
    .collection("sessions")
    .insertOne({
      id: randomUUID(),
      userId: user.id,
      tokenHash: digest(raw),
      csrfToken,
      expiresAt,
      createdAt: new Date(),
    });
  res.cookie(COOKIE_NAME, raw, {
    httpOnly: true,
    secure: config.secureCookies,
    sameSite: "lax",
    path: "/api",
    expires: expiresAt,
  });
  return { user: publicUser(user), csrfToken };
}

export function requireSession(db) {
  return async (req, res, next) => {
    const raw = req.cookies[COOKIE_NAME];
    if (!raw || typeof raw !== "string" || raw.length > 128)
      return res
        .status(401)
        .json({
          error: {
            code: "UNAUTHENTICATED",
            message: "Connectez-vous pour accéder à votre famille.",
          },
        });
    const session = await db
      .collection("sessions")
      .findOne({ tokenHash: digest(raw), expiresAt: { $gt: new Date() } });
    const user =
      session &&
      (await db
        .collection("users")
        .findOne({ id: session.userId, disabled: { $ne: true } }));
    if (!user)
      return res
        .status(401)
        .json({
          error: {
            code: "UNAUTHENTICATED",
            message: "Votre session a expiré. Reconnectez-vous.",
          },
        });
    req.session = session;
    req.user = user;
    next();
  };
}

export function csrfGuard(req, res, next) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  const provided = req.get("X-CSRF-Token") || "";
  const expected = req.session.csrfToken;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b))
    return res
      .status(403)
      .json({
        error: {
          code: "CSRF_INVALID",
          message: "La session de sécurité a changé. Rechargez la page.",
        },
      });
  next();
}

export function originGuard(config) {
  return (req, res, next) => {
    if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
    if (!config.origins.includes(req.get("Origin")))
      return res
        .status(403)
        .json({
          error: {
            code: "ORIGIN_INVALID",
            message: "Origine de la requête non autorisée.",
          },
        });
    next();
  };
}
