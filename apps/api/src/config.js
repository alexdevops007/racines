import { config as dotenv } from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
const projectRoot = fileURLToPath(new URL("../../../", import.meta.url));
dotenv({
  path: fileURLToPath(new URL("../../../.env", import.meta.url)),
  quiet: true,
});
dotenv({ quiet: true });

export function loadConfig(env = process.env) {
  const production = env.NODE_ENV === "production";
  const appOrigin = env.APP_ORIGIN || "http://localhost:3000";
  const origins = appOrigin
    .split(",")
    .map((value) => new URL(value.trim()).origin);
  if (
    production &&
    origins.some((origin) => !origin.startsWith("https://")) &&
    env.ALLOW_HTTP_LOCAL !== "true"
  ) {
    throw new Error(
      "APP_ORIGIN doit utiliser HTTPS en production. ALLOW_HTTP_LOCAL=true est réservé au Docker local.",
    );
  }
  const storageDriver = env.STORAGE_DRIVER || "local";
  if (!["local", "r2"].includes(storageDriver))
    throw new Error("STORAGE_DRIVER doit être local ou r2.");
  if (
    storageDriver === "r2" &&
    [
      "R2_ACCOUNT_ID",
      "R2_ACCESS_KEY_ID",
      "R2_SECRET_ACCESS_KEY",
      "R2_BUCKET",
    ].some((key) => !env[key])
  ) {
    throw new Error("La configuration privée Cloudflare R2 est incomplète.");
  }
  const mongoUri =
    env.MONGODB_URI || (production ? "" : "mongodb://127.0.0.1:27017");
  if (!mongoUri) {
    throw new Error("MONGODB_URI est obligatoire en production.");
  }
  if (!/^mongodb(?:\+srv)?:\/\//.test(mongoUri)) {
    throw new Error(
      "MONGODB_URI doit commencer par mongodb:// ou mongodb+srv://.",
    );
  }
  if (/[<>]/.test(mongoUri) || /A_REMPLACER/i.test(mongoUri)) {
    throw new Error(
      "MONGODB_URI contient encore une valeur modèle. Remplacez notamment <db_password> par le mot de passe Atlas encodé dans votre fichier privé.",
    );
  }
  const dbName = (
    env.MONGODB_DB || (production ? "" : "racines_local")
  ).trim();
  if (!dbName) throw new Error("MONGODB_DB est obligatoire en production.");
  return {
    port: Number(env.PORT || 4000),
    mongoUri,
    dbName,
    production,
    origins,
    secureCookies: production && env.ALLOW_HTTP_LOCAL !== "true",
    trustProxy: env.TRUST_PROXY === "1" ? 1 : false,
    sessionDays: Math.max(1, Math.min(30, Number(env.SESSION_DAYS || 7))),
    storageDriver,
    localDir: path.resolve(
      projectRoot,
      env.STORAGE_LOCAL_DIR || "./.data/media",
    ),
    r2: {
      accountId: env.R2_ACCOUNT_ID,
      accessKeyId: env.R2_ACCESS_KEY_ID,
      secretAccessKey: env.R2_SECRET_ACCESS_KEY,
      bucket: env.R2_BUCKET,
    },
  };
}
