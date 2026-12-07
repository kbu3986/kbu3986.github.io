#!/usr/bin/env node
/**
 * Unified prebuild ads.txt generator for all Next.js apps in kbu3986.github.io.
 * Resolves NEXT_PUBLIC_ADSENSE_ID from process.env, then app-local .env* files,
 * then monorepo root .env* files.
 * Writes: google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0 -> <appDir>/public/ads.txt
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");

const ENV_CANDIDATES = [
  ".env.production.local",
  ".env.local",
  ".env.production",
  ".env",
];

function readEnvVarFromDir(dir, key) {
  for (const filename of ENV_CANDIDATES) {
    const fullPath = path.join(dir, filename);
    if (!fs.existsSync(fullPath)) continue;
    const content = fs.readFileSync(fullPath, "utf8");
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const eqIdx = line.indexOf("=");
      if (eqIdx === -1) continue;
      if (line.slice(0, eqIdx).trim() !== key) continue;
      let val = line.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1).trim();
      }
      if (val) return val;
    }
  }
  return "";
}

export function extractPubId(raw) {
  if (!raw) return "";
  const trimmed = String(raw).trim();
  if (!trimmed) return "";

  const metaMatch = trimmed.match(/content\s*=\s*["']([^"']+)["']/i);
  const candidate = metaMatch?.[1] ? metaMatch[1].trim() : trimmed;

  const pubMatch = candidate.match(/(?:ca-)?(pub-\d{16})(?!\d)/i);
  if (pubMatch?.[1]) {
    return pubMatch[1].toLowerCase();
  }
  const digitsOnly = candidate.replace(/^ca-/i, "").trim();
  if (/^\d{16}$/.test(digitsOnly)) {
    return `pub-${digitsOnly}`;
  }
  return "";
}

export function generateAdsTxt(targetDir = process.cwd(), env = process.env) {
  const resolvedTarget = path.resolve(targetDir);
  const appName = path.basename(resolvedTarget);

  const rawAdsense =
    env.NEXT_PUBLIC_ADSENSE_ID ||
    readEnvVarFromDir(resolvedTarget, "NEXT_PUBLIC_ADSENSE_ID") ||
    (resolvedTarget !== REPO_ROOT
      ? readEnvVarFromDir(REPO_ROOT, "NEXT_PUBLIC_ADSENSE_ID")
      : "");

  const pubId = extractPubId(rawAdsense);
  if (!pubId) {
    console.log(
      `[prebuild:${appName}] NEXT_PUBLIC_ADSENSE_ID not set or invalid — skipping public/ads.txt generation.`
    );
    return { written: false, skipped: true, pubId: "", adsTxtPath: "" };
  }

  const publicDir = path.join(resolvedTarget, "public");
  const adsTxtPath = path.join(publicDir, "ads.txt");
  const record = `google.com, ${pubId}, DIRECT, f08c47fec0942fa0\n`;

  fs.mkdirSync(publicDir, { recursive: true });
  if (fs.existsSync(adsTxtPath)) {
    const existing = fs.readFileSync(adsTxtPath, "utf8");
    if (existing.trim() === record.trim()) {
      console.log(
        `[prebuild:${appName}] public/ads.txt already up to date for ${pubId}`
      );
      return { written: false, skipped: false, pubId, adsTxtPath };
    }
  }

  fs.writeFileSync(adsTxtPath, record, "utf8");
  console.log(`[prebuild:${appName}] Generated public/ads.txt for ${pubId}`);
  return { written: true, skipped: false, pubId, adsTxtPath };
}

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMain) {
  generateAdsTxt(process.argv[2] || process.cwd());
}
