import { randomBytes } from "node:crypto";
import { readFile, writeFile, access } from "node:fs/promises";
const root = new URL("../", import.meta.url);
try {
  await access(new URL(".env", root));
  console.log(".env existe déjà : aucune valeur modifiée.");
  process.exit(0);
} catch {}
let template = await readFile(new URL(".env.example", root), "utf8");
template = template
  .replace(
    /^ADMIN_PASSWORD=$/m,
    `ADMIN_PASSWORD=${randomBytes(24).toString("base64url")}`,
  )
  .replace(
    /^SEED_DEMO_PASSWORD=$/m,
    `SEED_DEMO_PASSWORD=${randomBytes(24).toString("base64url")}`,
  );
await writeFile(new URL(".env", root), template, { flag: "wx", mode: 0o600 });
console.log(
  ".env créé avec deux mots de passe aléatoires. Ouvrez-le localement dans VS Code.",
);
console.log("Démarrage : docker compose up -d --build");
console.log(
  "Familles vides : docker compose exec api node apps/api/src/bootstrap.js",
);
console.log(
  "Ou familles fictives : docker compose exec api node apps/api/src/seed.js",
);
