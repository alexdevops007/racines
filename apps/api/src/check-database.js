import { MongoClient } from "mongodb";
import { loadConfig } from "./config.js";

let client;
try {
  const config = loadConfig();
  client = new MongoClient(config.mongoUri, {
    serverSelectionTimeoutMS: 10000,
    connectTimeoutMS: 10000,
  });
  await client.connect();
  await client.db(config.dbName).command({ ping: 1 });
  console.log(`Connexion MongoDB réussie pour la base « ${config.dbName} ».`);
} catch (error) {
  if (error?.message?.startsWith("MONGODB_")) {
    console.error(error.message);
  } else if ([18, 8000].includes(error?.code)) {
    console.error(
      "Connexion MongoDB refusée : vérifiez l’utilisateur Atlas et son mot de passe.",
    );
  } else {
    console.error(
      "Connexion MongoDB impossible : vérifiez l’URI, l’accès réseau Atlas et l’adresse IP autorisée.",
    );
  }
  process.exitCode = 1;
} finally {
  await client?.close().catch(() => {});
}
