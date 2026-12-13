#!/usr/bin/env node
// build.mjs - assemble the Cloudflare Pages upload directory.
//
// Cloudflare Pages takes one directory and needs the static site AND
// _worker.js at its root. The repo is split (web/, api/, assets/, docs/),
// so this script builds that directory:
//
//   dist/index.html, dist/zk-*.js, ...   <- everything in web/
//   dist/_worker.js                      <- api/_worker.js
//
// Run:  node build.mjs
// Deploy: npx -y wrangler@3 pages deploy dist --project-name=zaker-eg --branch=main --no-bundle --commit-dirty=true

import { cp, rm, stat, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(root, "dist");
const webDir = path.join(root, "web");
const workerSrc = path.join(root, "api", "_worker.js");

async function need(p, label) {
  try {
    const s = await stat(p);
    if (!s.isFile()) throw new Error("not a file");
  } catch {
    console.error(`build: ${label} is missing (${p})`);
    process.exit(1);
  }
}

async function count(dir) {
  let n = 0;
  for (const e of await readdir(dir, { withFileTypes: true })) {
    n += e.isDirectory() ? await count(path.join(dir, e.name)) : 1;
  }
  return n;
}

await need(path.join(webDir, "index.html"), "web/index.html");
await need(workerSrc, "api/_worker.js");

// Start clean every time so nothing stale survives in dist/.
await rm(dist, { recursive: true, force: true });

// web/ becomes the root of dist/.
await cp(webDir, dist, { recursive: true });

// The Pages Functions worker goes at the root, next to index.html.
await cp(workerSrc, path.join(dist, "_worker.js"));

await need(path.join(dist, "_worker.js"), "dist/_worker.js");
await need(path.join(dist, "index.html"), "dist/index.html");

const files = await count(dist);
const workerBytes = (await stat(path.join(dist, "_worker.js"))).size;
console.log(`build: dist/ ready - ${files} files, _worker.js at the root (${workerBytes} bytes)`);
