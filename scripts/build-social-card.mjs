import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { Resvg } from "@resvg/resvg-js";

const outputDirectory = resolve("public");
const outputFile = resolve(outputDirectory, "og-image.png");
const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#ffffff"/>
  <rect x="54" y="54" width="1092" height="522" rx="32" fill="#f5f5f7"/>
  <text x="110" y="225" fill="#1d1d1f" font-family="Arial, sans-serif" font-size="26" font-weight="600">AURORA DEL PINO GALLARDO · PRODUCT DESIGNER</text>
  <text x="110" y="350" fill="#1d1d1f" font-family="Arial, sans-serif" font-size="82" font-weight="700" letter-spacing="-4">Products that feel</text>
  <text x="110" y="445" fill="#6e6e73" font-family="Arial, sans-serif" font-size="82" font-weight="700" letter-spacing="-4">clear and human.</text>
  <text x="110" y="520" fill="#6e6e73" font-family="Arial, sans-serif" font-size="22">auroradpgallardo@gmail.com</text>
</svg>`;

await mkdir(outputDirectory, { recursive: true });
const image = new Resvg(svg, { fitTo: { mode: "width", value: 1200 } }).render();
await writeFile(outputFile, image.asPng());
console.log(`public/og-image.png ${image.width}x${image.height}`);
