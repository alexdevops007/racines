import { randomUUID } from "node:crypto";
import { loadConfig } from "./config.js";
import { connectDatabase } from "./db.js";
import { hashPassword } from "./security.js";
import { email, password } from "./validation.js";

let client;
try {
  const config = loadConfig();
  const adminEmail = email.parse(process.env.ADMIN_EMAIL);
  const adminPassword = password.parse(process.env.ADMIN_PASSWORD);
  const adminName = (process.env.ADMIN_NAME || "Administrateur").trim();
  if (adminName.length < 2 || adminName.length > 100)
    throw new Error("ADMIN_NAME doit contenir entre 2 et 100 caractères.");
  const connection = await connectDatabase(config);
  client = connection.client;
  const db = connection.db;
  if (
    (await db.collection("users").countDocuments({})) ||
    (await db.collection("families").countDocuments({}))
  )
    throw new Error(
      "La base contient déjà des comptes ou des familles. L’initialisation ne modifie jamais une base existante.",
    );
  const createdAt = new Date().toISOString();
  const user = {
    id: randomUUID(),
    name: adminName,
    email: adminEmail,
    passwordHash: await hashPassword(adminPassword),
    isPlatformAdmin: true,
    createdAt,
  };
  await db.collection("users").insertOne(user);
  console.log(
    "Initialisation terminée : un administrateur central. Créez ensuite chaque famille depuis l’administration de la plateforme.",
  );
} catch (error) {
  console.error(
    error.name === "ZodError"
      ? "Renseignez ADMIN_EMAIL et ADMIN_PASSWORD (12 caractères minimum) dans votre environnement privé."
      : error.message?.includes("mongodb")
        ? "Connexion MongoDB impossible. Vérifiez la configuration privée."
        : error.message,
  );
  process.exitCode = 1;
} finally {
  await client?.close();
}
