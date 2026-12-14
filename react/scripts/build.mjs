#!/usr/bin/env node
// build.mjs - build the React app into react/dist, ready for Cloudflare Pages.
//
// Static assets (figures, logo, fonts, katex) stay in web/ and are copied in at
// build time, so this repo keeps one copy of them.
//
//   node react/scripts/build.mjs
//   npx wrangler@3 pages deploy react/dist --project-name=zaker-react --branch=main --no-bundle --commit-dirty=true

import { cp, rm, mkdir, stat } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const app = path.resolve(here, "..");
const root = path.resolve(app, "..");
const dist = path.join(app, "dist");

async function need(p, label) {
  try {
    const s = await stat(p);
    if (!s.isDirectory() && !s.isFile()) throw new Error("missing");
  } catch {
    console.error(`build: ${label} is missing (${p})`);
    process.exit(1);
  }
}

await need(path.join(app, "index.html"), "react/index.html");
await need(path.join(root, "api", "_worker.js"), "api/_worker.js");

execFileSync(process.platform === "win32" ? "npx.cmd" : "npx", ["vite", "build"], {
  cwd: app,
  stdio: "inherit"
});

// The same static assets the vanilla site serves from web/.
for (const dir of ["figures", "logo", "fonts", "katex"]) {
  const from = path.join(root, "web", dir);
  await need(from, `web/${dir}`);
  await cp(from, path.join(dist, dir), { recursive: true });
}

// The live site's own stylesheets, linked from index.html, so the copy looks identical.
const { readdir } = await import('node:fs/promises');
for (const f of await readdir(path.join(root, "web"))) {
  if (f.endsWith(".css")) await cp(path.join(root, "web", f), path.join(dist, f));
}

// Pages advanced mode: one worker at the root serves /api and falls back to the app.
await cp(path.join(root, "api", "_worker.js"), path.join(dist, "_worker.js"));

console.log("build: react/dist ready");
