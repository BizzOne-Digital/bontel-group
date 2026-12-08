// Generates the bundled SVG design assets (logo, category art, placeholders, OG image).
// Run: node scripts/generate-art.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const out = join(process.cwd(), "public", "images");
mkdirSync(join(out, "categories"), { recursive: true });
mkdirSync(join(out, "logo"), { recursive: true });

const NAVY = "#071625";
const BLUE = "#006BFF";
const SKY = "#00A9F5";

function gearPath(cx, cy, rOuter, rInner, teeth) {
  const pts = [];
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const w = step * 0.22;
    const p = (r, ang) => `${(cx + r * Math.cos(ang)).toFixed(2)},${(cy + r * Math.sin(ang)).toFixed(2)}`;
    pts.push(p(rInner, a - step / 2 + w), p(rOuter, a - w), p(rOuter, a + w), p(rInner, a + step / 2 - w));
  }
  return `M${pts.join("L")}Z`;
}

const gearIcon = (fg = NAVY) => `
  <path d="${gearPath(60, 60, 54, 42, 10)}" fill="${fg}"/>
  <circle cx="60" cy="60" r="22" fill="#fff"/>
  <circle cx="60" cy="60" r="12" fill="${fg}"/>
  <path d="M14 92 L86 20 L104 20 L32 92 Z" fill="url(#lg)"/>
  <path d="M40 104 L108 36 L118 36 L50 104 Z" fill="${SKY}" opacity="0.9"/>`;

const defs = `<defs><linearGradient id="lg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="${BLUE}"/><stop offset="1" stop-color="${SKY}"/></linearGradient></defs>`;

function logo(dark) {
  const text = dark ? "#FFFFFF" : NAVY;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 124" role="img" aria-label="FindYourParts by Bontel Group">${defs}
  <g>${gearIcon(dark ? "#FFFFFF" : NAVY)}</g>
  <text x="132" y="74" font-family="'Exo 2', 'Arial Black', sans-serif" font-weight="900" font-style="italic" font-size="58" letter-spacing="-1.5"><tspan fill="${text}">FindYour</tspan><tspan fill="${BLUE}">Parts</tspan></text>
  <text x="200" y="104" font-family="Inter, Arial, sans-serif" font-weight="700" font-size="15" letter-spacing="6" fill="${text}">BY BONTEL GROUP</text>
</svg>`;
}

writeFileSync(join(out, "logo", "logo.svg"), logo(false));
writeFileSync(join(out, "logo", "logo-dark.svg"), logo(true));
writeFileSync(
  join(out, "logo", "icon.svg"),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 124 124">${defs}${gearIcon()}</svg>`
);
writeFileSync(
  join(process.cwd(), "src", "app", "icon.svg"),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 124 124">${defs}<rect width="124" height="124" rx="24" fill="#fff"/>${gearIcon()}</svg>`
);

// ---- Category illustrations (800x800) -------------------------------------------
const frame = (body, extraDefs = "") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800">
<defs>
  <radialGradient id="bg" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#EEF3FA"/></radialGradient>
  <linearGradient id="steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E7ECF3"/><stop offset=".45" stop-color="#A7B2C1"/><stop offset="1" stop-color="#5D6B7E"/></linearGradient>
  <linearGradient id="dark" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3A4657"/><stop offset="1" stop-color="#0E1621"/></linearGradient>
  <linearGradient id="blue" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${BLUE}"/><stop offset="1" stop-color="${SKY}"/></linearGradient>
  <linearGradient id="red" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F0443A"/><stop offset="1" stop-color="#A8141A"/></linearGradient>
  <linearGradient id="gold" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFD54A"/><stop offset=".5" stop-color="#F5B400"/><stop offset="1" stop-color="#B57F00"/></linearGradient>
  ${extraDefs}
</defs>
<rect width="800" height="800" fill="url(#bg)"/>
<ellipse cx="400" cy="690" rx="250" ry="26" fill="#0B1726" opacity=".12"/>
${body}
</svg>`;

const holes = Array.from({ length: 24 }, (_, i) => {
  const a = (i / 24) * Math.PI * 2;
  const r = i % 2 ? 150 : 185;
  return `<circle cx="${(380 + r * Math.cos(a)).toFixed(1)}" cy="${(400 + r * Math.sin(a)).toFixed(1)}" r="8" fill="#4B5767"/>`;
}).join("");
const lugs = Array.from({ length: 5 }, (_, i) => {
  const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
  return `<circle cx="${(380 + 52 * Math.cos(a)).toFixed(1)}" cy="${(400 + 52 * Math.sin(a)).toFixed(1)}" r="9" fill="#1B2533"/>`;
}).join("");

const art = {
  "brake-system": frame(`
  <circle cx="380" cy="400" r="235" fill="url(#steel)"/>
  <circle cx="380" cy="400" r="228" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="3"/>
  ${holes}
  <circle cx="380" cy="400" r="105" fill="url(#dark)"/>
  <circle cx="380" cy="400" r="80" fill="url(#steel)"/>
  ${lugs}
  <circle cx="380" cy="400" r="22" fill="#1B2533"/>
  <path d="M560 210 C660 280 690 420 640 540 L560 505 C595 420 585 320 520 255 Z" fill="url(#red)"/>
  <rect x="590" y="330" width="50" height="22" rx="8" fill="#fff" opacity=".85" transform="rotate(68 615 341)"/>`),

  "engine-parts": frame(`
  <rect x="270" y="170" width="260" height="210" rx="26" fill="url(#steel)"/>
  <rect x="270" y="205" width="260" height="14" fill="#5D6B7E"/>
  <rect x="270" y="232" width="260" height="10" fill="#5D6B7E"/>
  <rect x="270" y="254" width="260" height="10" fill="#5D6B7E"/>
  <circle cx="400" cy="320" r="34" fill="url(#dark)"/>
  <path d="M372 330 L340 560 L460 560 L428 330 Z" fill="url(#dark)"/>
  <circle cx="400" cy="600" r="88" fill="url(#steel)"/>
  <circle cx="400" cy="600" r="48" fill="url(#dark)"/>
  <circle cx="400" cy="600" r="20" fill="url(#blue)"/>`),

  suspension: frame(`
  <rect x="380" y="90" width="40" height="560" rx="16" fill="url(#steel)"/>
  <rect x="352" y="420" width="96" height="250" rx="22" fill="url(#dark)"/>
  <rect x="330" y="96" width="140" height="34" rx="10" fill="url(#dark)"/>
  ${Array.from({ length: 8 }, (_, i) => `<ellipse cx="400" cy="${170 + i * 38}" rx="128" ry="26" fill="none" stroke="url(#gold)" stroke-width="26"/>`).join("")}
  <rect x="300" y="460" width="200" height="30" rx="10" fill="url(#blue)"/>`),

  electrical: frame(`
  <circle cx="380" cy="420" r="210" fill="url(#steel)"/>
  ${Array.from({ length: 18 }, (_, i) => `<rect x="372" y="215" width="16" height="72" rx="6" fill="#4B5767" transform="rotate(${i * 20} 380 420)"/>`).join("")}
  <circle cx="380" cy="420" r="125" fill="url(#dark)"/>
  <circle cx="380" cy="420" r="70" fill="url(#steel)"/>
  <circle cx="380" cy="420" r="30" fill="url(#blue)"/>
  <rect x="560" y="300" width="120" height="60" rx="14" fill="url(#dark)"/>
  <circle cx="690" cy="330" r="16" fill="url(#red)"/>`),

  filters: frame(`
  <g transform="rotate(-8 320 400)">
    <rect x="110" y="250" width="380" height="260" rx="22" fill="#1B2533"/>
    <rect x="128" y="268" width="344" height="224" rx="12" fill="url(#red)"/>
    ${Array.from({ length: 17 }, (_, i) => `<rect x="${138 + i * 20}" y="268" width="6" height="224" fill="#7E0E12" opacity=".55"/>`).join("")}
  </g>
  <rect x="470" y="330" width="210" height="300" rx="30" fill="url(#dark)"/>
  <ellipse cx="575" cy="330" rx="105" ry="30" fill="#3A4657"/>
  <ellipse cx="575" cy="330" rx="50" ry="14" fill="url(#steel)"/>
  <rect x="470" y="440" width="210" height="36" fill="url(#blue)"/>`),

  "body-parts": frame(`
  <path d="M110 470 C150 330 330 250 560 240 C640 236 700 260 700 300 L700 420 C700 470 650 520 560 530 L170 560 C120 562 100 520 110 470 Z" fill="url(#dark)"/>
  <path d="M150 470 C190 360 340 300 540 292 C610 290 650 305 652 330 L652 410 C652 450 610 480 540 486 L200 506 C160 508 142 494 150 470 Z" fill="url(#steel)" opacity=".9"/>
  <circle cx="300" cy="420" r="62" fill="url(#dark)"/>
  <circle cx="300" cy="420" r="38" fill="#E6F3FF"/>
  <circle cx="470" cy="400" r="62" fill="url(#dark)"/>
  <circle cx="470" cy="400" r="38" fill="#E6F3FF"/>
  <path d="M190 500 C320 470 480 460 620 440" stroke="url(#blue)" stroke-width="14" fill="none" stroke-linecap="round"/>`),

  accessories: frame(`
  <path d="M170 190 L470 170 C500 168 520 190 520 220 L540 610 C542 640 520 660 490 660 L210 670 C180 670 160 650 158 620 L140 230 C138 205 150 192 170 190 Z" fill="url(#dark)"/>
  ${Array.from({ length: 9 }, (_, i) => `<rect x="${195 + i * 34}" y="240" width="14" height="370" rx="7" fill="#2E3A4A"/>`).join("")}
  <path d="M520 250 L640 245 C665 244 680 262 680 285 L688 560 C688 585 672 600 648 600 L545 602 Z" fill="url(#dark)" opacity=".85"/>
  <rect x="200" y="190" width="300" height="20" rx="10" fill="url(#blue)" opacity=".85"/>`),

  "tires-wheels": frame(`
  <circle cx="400" cy="400" r="270" fill="#141B24"/>
  ${Array.from({ length: 36 }, (_, i) => `<rect x="392" y="128" width="16" height="34" rx="4" fill="#263241" transform="rotate(${i * 10} 400 400)"/>`).join("")}
  <circle cx="400" cy="400" r="190" fill="url(#steel)"/>
  <circle cx="400" cy="400" r="176" fill="#2A3442"/>
  ${Array.from({ length: 5 }, (_, i) => `<path d="M390 400 L370 240 L430 240 L410 400 Z" fill="url(#steel)" transform="rotate(${i * 72} 400 400)"/>`).join("")}
  <circle cx="400" cy="400" r="58" fill="url(#steel)"/>
  <circle cx="400" cy="400" r="24" fill="url(#blue)"/>`),
};

for (const [name, svg] of Object.entries(art)) writeFileSync(join(out, "categories", `${name}.svg`), svg);

writeFileSync(
  join(out, "placeholder-product.svg"),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000"><rect width="1000" height="1000" fill="#F4F7FC"/>
  <g transform="translate(380 330) scale(2)" opacity=".5">${defs}${gearIcon("#A7B2C1")}</g>
  <text x="500" y="690" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="34" font-weight="600" fill="#667085">Image coming soon</text></svg>`
);

writeFileSync(
  join(out, "og-image.svg"),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630">${defs}
  <rect width="1200" height="630" fill="${NAVY}"/>
  <path d="M860 0 L1200 0 L1200 630 L560 630 Z" fill="#10263D"/>
  <path d="M980 0 L1060 0 L760 630 L680 630 Z" fill="url(#lg)" opacity=".9"/>
  <g transform="translate(80 170) scale(1.2)">${gearIcon("#FFFFFF")}</g>
  <text x="80" y="420" font-family="'Exo 2','Arial Black',sans-serif" font-style="italic" font-weight="900" font-size="96"><tspan fill="#fff">FindYour</tspan><tspan fill="${SKY}">Parts</tspan></text>
  <text x="84" y="480" font-family="Inter, Arial, sans-serif" font-size="30" fill="#C9D6E6">Automotive Parts Marketplace · By Bontel Group</text></svg>`
);

console.log("Art generated in", out);
