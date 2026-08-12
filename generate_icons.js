const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const iconsDir = path.join(__dirname, 'icons');
if (!fs.existsSync(iconsDir)) fs.mkdirSync(iconsDir);

// Simple SVG icon content
const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 24 24" fill="#121212">
  <rect width="24" height="24" rx="4" fill="#121212"/>
  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" fill="#8ab4f8"/>
</svg>`;

fs.writeFileSync(path.join(iconsDir, 'icon.svg'), svgContent);
console.log('SVG Icon Generated. Convert to PNG or substitute standard 16/32/48/128 PNGs.');

// Generate PNG icons
const sizes = [16, 32, 48, 128];
sizes.forEach((size) => {
  sharp(path.join(iconsDir, 'icon.svg'))
    .resize(size, size)
    .toFile(path.join(iconsDir, `icon${size}.png`))
    .then(() => {
      console.log(`PNG Icon ${size}x${size} Generated.`);
    });
});
