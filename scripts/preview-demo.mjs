import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.resolve(fileURLToPath(new URL("../preview/", import.meta.url)));
try {
  await stat(path.join(root, "index.html"));
} catch {
  console.error(
    "Le dossier preview/ est fourni dans le ZIP. Dans le dépôt : npm run build:site, puis copiez dist/ dans preview/.",
  );
  process.exit(1);
}
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ico": "image/x-icon",
};
const port = Number(process.env.PREVIEW_PORT || 4173);
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    const pathname = decodeURIComponent(url.pathname);
    let target = path.resolve(root, "." + pathname);
    if (!target.startsWith(root + path.sep) && target !== root) {
      res.writeHead(403);
      return res.end();
    }
    if (pathname === "/") target = path.join(root, "index.html");
    let bytes;
    try {
      bytes = await readFile(target);
    } catch {
      target = path.join(root, "index.html");
      bytes = await readFile(target);
    }
    res.writeHead(200, {
      "Content-Type": mime[path.extname(target)] || "application/octet-stream",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    });
    res.end(bytes);
  } catch {
    res.writeHead(400);
    res.end("Requête invalide.");
  }
});
server.on("error", () => {
  console.error(
    "Port indisponible. Arrêtez l’autre aperçu ou définissez PREVIEW_PORT.",
  );
  process.exitCode = 1;
});
server.listen(port, "127.0.0.1", () =>
  console.log(
    `Aperçu fictif RACINES : http://localhost:${port} — Ctrl+C pour arrêter.`,
  ),
);
