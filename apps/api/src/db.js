import { MongoClient } from "mongodb";
import { randomUUID } from "node:crypto";

export async function connectDatabase(config) {
  const client = new MongoClient(config.mongoUri, {
    serverSelectionTimeoutMS: 10000,
    maxPoolSize: 20,
  });
  await client.connect();
  const db = client.db(config.dbName);
  await ensureIndexes(db);
  return { client, db };
}

export async function ensureIndexes(db) {
  await Promise.all([
    db.collection("users").createIndex({ id: 1 }, { unique: true }),
    db.collection("users").createIndex({ email: 1 }, { unique: true }),
    db.collection("families").createIndex({ id: 1 }, { unique: true }),
    db
      .collection("families")
      .createIndex({ publicSlug: 1 }, { unique: true, sparse: true }),
    db.collection("sessions").createIndex({ tokenHash: 1 }, { unique: true }),
    db
      .collection("sessions")
      .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db.collection("sessions").createIndex({ userId: 1 }),
    db
      .collection("memberships")
      .createIndex({ familyId: 1, userId: 1 }, { unique: true }),
    db.collection("memberships").createIndex({ userId: 1 }),
    db
      .collection("invitations")
      .createIndex({ tokenHash: 1 }, { unique: true }),
    db
      .collection("invitations")
      .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db
      .collection("familyLocks")
      .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    ...[
      "persons",
      "unions",
      "parentLinks",
      "twinLinks",
      "supplementaryIntroductions",
      "stories",
      "media",
      "memberships",
      "audit",
    ].map((name) =>
      db.collection(name).createIndex({ familyId: 1, id: 1 }, { unique: true }),
    ),
    db
      .collection("parentLinks")
      .createIndex({ familyId: 1, parentId: 1, childId: 1 }, { unique: true }),
    db.collection("audit").createIndex({ familyId: 1, createdAt: -1 }),
    db.collection("persons").createIndex({ familyId: 1, isPublic: 1 }),
    db.collection("stories").createIndex({ familyId: 1, date: 1 }),
    db.collection("media").createIndex({ familyId: 1, createdAt: -1 }),
  ]);
}

export function clean(document) {
  if (!document) return document;
  const { _id, passwordHash, tokenHash, objectKey, thumbnailKey, ...safe } = document;
  return safe;
}

export async function familyRows(db, collection, familyId, limit = 10000) {
  return (
    await db.collection(collection).find({ familyId }).limit(limit).toArray()
  ).map(clean);
}

export async function withFamilyLock(db, familyId, callback) {
  const owner = randomUUID();
  const now = new Date();
  try {
    await db
      .collection("familyLocks")
      .findOneAndUpdate(
        { _id: familyId, expiresAt: { $lte: now } },
        { $set: { owner, expiresAt: new Date(now.getTime() + 30000) } },
        { upsert: true },
      );
  } catch (error) {
    if (error.code === 11000) {
      const busy = new Error(
        "Une modification est déjà en cours. Réessayez dans quelques secondes.",
      );
      busy.status = 409;
      busy.code = "FAMILY_BUSY";
      throw busy;
    }
    throw error;
  }
  try {
    return await callback();
  } finally {
    await db.collection("familyLocks").deleteOne({ _id: familyId, owner });
  }
}
