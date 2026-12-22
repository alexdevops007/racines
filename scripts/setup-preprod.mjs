import { randomBytes } from "node:crypto";
import { readFile, writeFile, access } from "node:fs/promises";
import { parse } from "dotenv";

const root = new URL("../", import.meta.url);
const destination = new URL(".env.preprod", root);

try {
  await access(destination);
  console.log(".env.preprod existe déjà : aucune valeur modifiée.");
  process.exit(0);
} catch {}

let template = await readFile(
  new URL(".env.preprod.example", root),
  "utf8",
);

// Reuse only the local administrator identity when it exists. Passwords,
// database URIs and storage keys are deliberately never copied to preprod.
try {
  const local = parse(await readFile(new URL(".env", root), "utf8"));
  for (const key of ["ADMIN_NAME", "ADMIN_EMAIL"]) {
    const value = String(local[key] || "").trim();
    if (value)
      template = template.replace(
        new RegExp(`^${key}=.*$`, "m"),
        `${key}=${JSON.stringify(value)}`,
      );
  }
} catch {}

template = template.replace(
  /^ADMIN_PASSWORD=$/m,
  `ADMIN_PASSWORD=${randomBytes(24).toString("base64url")}`,
);

await writeFile(destination, template, { flag: "wx", mode: 0o600 });
console.log(
  ".env.preprod créé (droits 600) avec un nouveau mot de passe administrateur aléatoire.",
);
console.log(
  "À compléter localement : URL Vercel réelle, URI Atlas et valeurs R2 marquées A_REMPLACER.",
);
console.log(
  "Aucun mot de passe, URI MongoDB ni identifiant de stockage du fichier .env local n’a été copié.",
);
