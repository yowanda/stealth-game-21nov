// serve.ts — tiny static server for local playtesting of The Quiet Ledger.
// Serves game/ at http://localhost:8080. Not part of the graded entry.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { join, extname, normalize } from "node:path";

const ROOT = new URL("./game/", import.meta.url).pathname;
const PORT = 8080;
const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
};

const server = createServer(async (req, res) => {
  const path = normalize(join(ROOT, decodeURIComponent(req.url?.split("?")[0] || "/index.html")));
  if (!path.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
  try {
    const data = await readFile(path.endsWith("/") ? join(path, "index.html") : path);
    res.writeHead(200, { "content-type": TYPES[extname(path)] || "application/octet-stream" });
    res.end(data);
  } catch {
    res.writeHead(404, { "content-type": "text/plain" });
    res.end("not found");
  }
});

server.listen(PORT, () => {
  console.log(`The Quiet Ledger at http://localhost:${PORT}/`);
});
