import { cp } from "node:fs/promises";
import path from "node:path";

const appRoot = path.resolve(import.meta.dirname, "..");
const output = path.join(appRoot, ".next/standalone/apps/web");

// Next.js traces server dependencies; include browser assets for standalone use.
await Promise.all([
  cp(path.join(appRoot, "public"), path.join(output, "public"), {
    recursive: true,
  }),
  cp(path.join(appRoot, ".next/static"), path.join(output, ".next/static"), {
    recursive: true,
  }),
]);
