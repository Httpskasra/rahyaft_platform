import { rm } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

// Development type validators can retain routes that were deleted or renamed.
// A production build must generate its route types from the current source tree.
const outputDirectory = process.env.NEXT_DIST_DIR || ".next";
if (!/^\.next(?:-[A-Za-z0-9_-]+)?$/.test(outputDirectory)) {
  throw new Error("NEXT_DIST_DIR must be .next or a .next-* directory");
}
await rm(resolve(fileURLToPath(new URL("..", import.meta.url)), outputDirectory), { recursive: true, force: true });
