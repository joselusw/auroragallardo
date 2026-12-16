import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

async function findFiles(directory, extension) {
  const files = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    files.map(async (file) => {
      const path = join(directory, file.name);
      if (file.isDirectory()) return findFiles(path, extension);
      return path.endsWith(extension) ? [path] : [];
    }),
  );
  return nested.flat();
}

const externalScripts = await findFiles("dist/_assets", ".js");
const externalBytes = (
  await Promise.all(externalScripts.map(async (file) => gzipSync(await readFile(file)).byteLength))
).reduce((total, size) => total + size, 0);
const pages = [];
for (const file of await findFiles("dist", ".html")) {
  const html = await readFile(file, "utf8");
  const inlineScripts = [];
  for (const [, attributes, body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (!/\bsrc\s*=/.test(attributes) && !/application\/ld\+json/i.test(attributes)) {
      inlineScripts.push(Buffer.from(body));
    }
  }
  const inlineBytes = inlineScripts.reduce((total, code) => total + gzipSync(code).byteLength, 0);
  pages.push({ file, bytes: inlineBytes + externalBytes });
}

const largestPage = pages.reduce((largest, page) => (page.bytes > largest.bytes ? page : largest), {
  file: "none",
  bytes: 0,
});
const limit = 60 * 1024;
console.log(
  `Largest page JS (${largestPage.file}): ${(largestPage.bytes / 1024).toFixed(1)} KB / 60 KB`,
);
if (largestPage.bytes >= limit) process.exitCode = 1;
