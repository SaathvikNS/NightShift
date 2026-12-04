const fs = require('node:fs/promises');
const path = require('node:path');
const sharp = require('sharp');

const iconsDir = path.join(__dirname, 'icons');
const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 24 24">
  <rect width="24" height="24" rx="4" fill="#121212"/>
  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" fill="#8ab4f8"/>
</svg>`;

async function main() {
  await fs.mkdir(iconsDir, { recursive: true });
  const svgPath = path.join(iconsDir, 'icon.svg');
  await fs.writeFile(svgPath, svgContent);
  await Promise.all([16, 32, 48, 128].map(async (size) => {
    await sharp(Buffer.from(svgContent)).resize(size, size).png().toFile(path.join(iconsDir, `icon${size}.png`));
    console.log(`Generated ${size}x${size} icon.`);
  }));
}

main().catch((error) => {
  console.error('Icon generation failed:', error);
  process.exitCode = 1;
});