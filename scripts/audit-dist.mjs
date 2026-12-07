#!/usr/bin/env node
/**
 * Fast, deterministic pre-push static artifact auditor for kbu3986.github.io unified dist/.
 * Checks nested .git directories, required ownership files, forbidden iHerb links/copy,
 * internal AdSense developer placeholder copy, non-10-digit data-ad-slot attributes,
 * and local Windows filesystem path leaks.
 */
import fs from "node:fs";
import path from "node:path";

const distDir = path.resolve(process.argv[2] || "dist");
if (!fs.existsSync(distDir)) {
  console.error(`[audit-dist] Directory not found: ${distDir}`);
  process.exit(1);
}

const REQUIRED_ARTIFACTS = [
  ".nojekyll",
  "ads.txt",
  "8f4a7c2e9b1d4063a5e8f2c7b9d1046e.txt",
  "robots.txt",
  "sitemap.xml",
  "sitemap-index.xml",
  "index.html",
  path.join("wattcheck-global", "index.html"),
  path.join("worthmove-global", "index.html"),
  path.join("puregram-global", "index.html"),
];

const AUDIT_EXTS = new Set([".html", ".js", ".txt", ".xml", ".json"]);
const MANAGED_SUBS = new Set(["wattcheck-global", "worthmove-global", "puregram-global"]);

const CHECKS = [
  { name: "Forbidden iHerb reference", regex: /iherb|\uC544\uC774\uD5C8\uBE0C/i },
  {
    name: "Internal AdSense developer text",
    regex: /Configure NEXT_PUBLIC|NEXT_PUBLIC_ADSENSE_ID\s*\uC5F0\uB3D9\s*\uC900\uBE44\s*\uC644\uB8CC|AdSense Ready/i,
  },
  { name: "Local Windows path leakage", regex: /C:\\Users\\|C:\/Users\//i },
];
const SLOT_REGEX = /data-ad-slot="([^"]*)"/gi;

const startMs = Date.now();
const nestedGit = [];
const violations = new Map();
for (const c of CHECKS) violations.set(c.name, []);
violations.set("Non-10-digit data-ad-slot", []);

const missing = REQUIRED_ARTIFACTS.filter((rel) => !fs.existsSync(path.join(distDir, rel)));

let filesScanned = 0;

function scanFile(fullPath, relPath) {
  filesScanned += 1;
  const text = fs.readFileSync(fullPath, "utf8");
  for (const check of CHECKS) {
    if (check.regex.test(text)) {
      violations.get(check.name).push(relPath);
    }
  }
  if (text.includes("data-ad-slot=")) {
    SLOT_REGEX.lastIndex = 0;
    let m;
    while ((m = SLOT_REGEX.exec(text)) !== null) {
      if (!/^\d{10}$/.test(m[1])) {
        violations.get("Non-10-digit data-ad-slot").push(`${relPath} (slot=${m[1]})`);
        break;
      }
    }
  }
}

function walkManaged(dir, isStaticChunksDir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === ".git") {
        nestedGit.push(path.relative(distDir, full));
        continue;
      }
      const nextIsStatic = isStaticChunksDir || entry.name === "static";
      walkManaged(full, nextIsStatic);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (!AUDIT_EXTS.has(ext)) continue;
      // Only check HTML/JSON/XML/TXT everywhere; check JS outside legacy retained _next/static chunks
      if (ext === ".js" && isStaticChunksDir) continue;
      scanFile(full, path.relative(distDir, full));
    }
  }
}

// Root files + managed sub-apps + check nested .git anywhere
for (const entry of fs.readdirSync(distDir, { withFileTypes: true })) {
  const full = path.join(distDir, entry.name);
  if (entry.isDirectory()) {
    if (entry.name === ".git") {
      nestedGit.push(entry.name);
      continue;
    }
    if (MANAGED_SUBS.has(entry.name)) {
      walkManaged(full, false);
    } else {
      // Check root hub route directories (en/, ko/, about/, privacy/) for HTML & nested .git
      walkManaged(full, false);
    }
  } else if (entry.isFile()) {
    const ext = path.extname(entry.name).toLowerCase();
    if (AUDIT_EXTS.has(ext)) {
      scanFile(full, entry.name);
    }
  }
}

const errors = [];
if (nestedGit.length > 0) {
  errors.push(`Nested .git directory in dist/: ${nestedGit.slice(0, 5).join(", ")}`);
}
if (missing.length > 0) {
  errors.push(`Missing required artifacts in dist/: ${missing.join(", ")}`);
}
for (const [name, hits] of violations.entries()) {
  if (hits.length > 0) {
    errors.push(`${name} (${hits.length} file(s): ${hits.slice(0, 5).join(", ")})`);
  }
}

const elapsedMs = Date.now() - startMs;
if (errors.length > 0) {
  console.error(`[audit-dist] FAILED in ${elapsedMs}ms (${filesScanned} files scanned):`);
  for (const e of errors) console.error(` - ${e}`);
  process.exit(1);
}

console.log(
  `[audit-dist] PASS in ${elapsedMs}ms (${filesScanned} files verified: 0 nested .git, 0 missing artifacts, 0 iHerb, 0 dev text, 0 invalid ad-slots, 0 local paths).`
);
