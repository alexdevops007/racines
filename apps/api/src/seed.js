import { createDemoData } from "@racines/domain";
import { loadConfig } from "./config.js";
import { connectDatabase } from "./db.js";
import { hashPassword } from "./security.js";
import { password } from "./validation.js";

let client;
try {
  const config = loadConfig();
  if (config.production && process.env.ALLOW_HTTP_LOCAL !== "true")
    throw new Error(
      "Le jeu de démonstration est interdit en production/préproduction. Utilisez bootstrap pour créer vos espaces vides.",
    );
  const seedPassword = password.parse(process.env.SEED_DEMO_PASSWORD);
  const connection = await connectDatabase(config);
  client = connection.client;
  const db = connection.db;
  if (
    (await db.collection("users").countDocuments({})) ||
    (await db.collection("families").countDocuments({}))
  )
    throw new Error(
      "Seed annulé : la base doit être vide. Aucune donnée existante n’a été modifiée. Choisissez une base de démonstration séparée.",
    );
  const data = createDemoData();
  const passwordHash = await hashPassword(seedPassword);
  const createdAt = new Date().toISOString();
  for (const [collection, rows] of Object.entries(data)) {
    if (!Array.isArray(rows) || !rows.length) continue;
    const records = rows.map((row) =>
      collection === "users"
        ? {
            ...row,
            email: row.email.toLowerCase(),
            passwordHash,
            ...(row.isPlatformAdmin
              ? {}
              : {
                  familyId: data.memberships.find(
                    (membership) => membership.userId === row.id,
                  )?.familyId,
                }),
            createdAt,
          }
        : { ...row },
    );
    await db.collection(collection).insertMany(records);
  }
  console.log(
    "Jeu fictif installé. Le mot de passe est celui de SEED_DEMO_PASSWORD.",
  );
  for (const user of data.users)
    console.log(
      `${user.email} — ${user.isPlatformAdmin ? "administration centrale" : "membre de sa famille uniquement"}`,
    );
} catch (error) {
  console.error(
    error.name === "ZodError"
      ? "Renseignez SEED_DEMO_PASSWORD avec un mot de passe de 12 caractères minimum."
      : error.message?.includes("mongodb")
        ? "Connexion MongoDB impossible. Vérifiez la configuration privée."
        : error.message,
  );
  process.exitCode = 1;
} finally {
  await client?.close();
}
