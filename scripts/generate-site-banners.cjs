// Gera os banners do carrossel a partir dos cartazes da LADHA:
//  - banner-*.jpg (1600x900, com logótipo) — carrossel da página de entrada;
//  - banner-*-panorama.jpg (2880x900, sem logótipo: o menu do site fica por cima) —
//    carrossel em toda a largura da página inicial (cerca de meio ecrã de altura).
// Uso (na pasta frontend):
//   node scripts/generate-site-banners.cjs design/posters public/site public/brand/ladha-logo-transparent.png
const sharp = require("sharp");
const path = require("path");

const [, , srcDir, outDir, logoPath] = process.argv;

const FORMATS = [
  { suffix: "", W: 1600, H: 900, dx: 0, dy: 0, scale: 1, posterH: 790, posterRight: 70, posterBottom: null, logo: true },
  { suffix: "-panorama", W: 2880, H: 900, dx: 200, dy: 30, scale: 0.85, posterH: 620, posterRight: 300, posterBottom: 70, logo: false },
];
const FONT = "Segoe UI, Arial, sans-serif";

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function lines(arr, { x, y, size, weight = 400, fill = "#fff", gap = 1.25, style = "normal", spacing = 0 }) {
  return arr
    .map(
      (t, i) =>
        `<text x="${x}" y="${y + i * size * gap}" font-family="${FONT}" font-size="${size}" font-weight="${weight}" font-style="${style}" letter-spacing="${spacing}" fill="${fill}">${esc(t)}</text>`,
    )
    .join("");
}

function pill(x, y, text, { size = 24, bg = "rgba(255,255,255,0.16)", fill = "#fff", padX = 22, h = 50 } = {}) {
  const w = Math.round(text.length * size * 0.74 + padX * 2);
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${bg}"/>
  <text x="${x + padX}" y="${y + h / 2 + size * 0.36}" font-family="${FONT}" font-size="${size}" font-weight="700" letter-spacing="2" fill="${fill}">${esc(text)}</text>`;
}

const drop = (cx, cy, s, fill) =>
  `<path transform="translate(${cx},${cy}) scale(${s})" d="M0,-60 C18,-30 40,-8 40,18 A40,40 0 1 1 -40,18 C-40,-8 -18,-30 0,-60 Z" fill="${fill}"/>`;

async function render({ poster, out, gradient, overlay }, { suffix, W, H, dx, dy, scale, posterH, posterRight, posterBottom, logo: withLogo }) {
  const posterPath = path.join(srcDir, poster);

  // Fundo: o cartaz ampliado e desfocado, coberto pelo gradiente da marca.
  const bgPhoto = await sharp(posterPath).resize(W, H, { fit: "cover" }).blur(18).modulate({ saturation: 0.6 }).toBuffer();
  const gradientSvg = Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      ${gradient.map((c, i) => `<stop offset="${i / (gradient.length - 1)}" stop-color="${c[0]}" stop-opacity="${c[1]}"/>`).join("")}
    </linearGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#g)"/>
    <circle cx="${W - 120}" cy="-60" r="320" fill="#ffffff" fill-opacity="0.06"/>
    <circle cx="140" cy="${H + 80}" r="260" fill="#ffffff" fill-opacity="0.05"/>
  </svg>`);

  // Cartaz original à direita, com cantos arredondados e sombra.
  const ph = posterH;
  const pw = Math.round((399 * ph) / 501);
  const px = W - pw - posterRight;
  // No panorâmico, o cartaz desce para não ficar debaixo do menu do site.
  const py = posterBottom === null ? Math.round((H - ph) / 2) : H - ph - posterBottom;
  const mask = Buffer.from(`<svg width="${pw}" height="${ph}"><rect width="${pw}" height="${ph}" rx="26" fill="#fff"/></svg>`);
  const posterImg = await sharp(posterPath)
    .resize(pw, ph, { kernel: "lanczos3" })
    .sharpen({ sigma: 0.8 })
    .composite([{ input: mask, blend: "dest-in" }])
    .png()
    .toBuffer();
  const shadow = Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    <defs><filter id="s" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="22"/></filter></defs>
    <rect x="${px + 10}" y="${py + 24}" width="${pw}" height="${ph}" rx="26" fill="#000" fill-opacity="0.45" filter="url(#s)"/>
  </svg>`);

  // Logótipo sobre pastilha branca.
  const logo = await sharp(logoPath).resize({ height: 64 }).png().toBuffer();
  const logoMeta = await sharp(logo).metadata();
  const logoPad = Buffer.from(`<svg width="${logoMeta.width + 36}" height="${64 + 24}"><rect width="100%" height="100%" rx="18" fill="#ffffff"/></svg>`);

  const textSvg = Buffer.from(
    `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg"><g transform="translate(${dx},${dy}) scale(${scale})">${overlay}</g></svg>`,
  );

  const file = out.replace(/\.jpg$/, `${suffix}.jpg`);
  await sharp(bgPhoto)
    .composite([
      { input: gradientSvg },
      { input: shadow },
      { input: posterImg, left: px, top: py },
      { input: textSvg },
      ...(withLogo
        ? [
            { input: logoPad, left: 88, top: 64 },
            { input: logo, left: 88 + 18, top: 64 + 12 },
          ]
        : []),
    ])
    .jpeg({ quality: 86, mozjpeg: true })
    .toFile(path.join(outDir, file));
  console.log("ok", file);
}

async function banner(spec) {
  for (const format of FORMATS) await render(spec, format);
}

(async () => {
  await banner({
    poster: "ref-ladha.jpg",
    out: "banner-palestra.jpg",
    gradient: [["#4a0d2c", 0.97], ["#8e1f54", 0.93], ["#b0306f", 0.9]],
    overlay: `
      ${pill(92, 200, "PALESTRA ONLINE")}
      ${lines(["Sangramento", "em Mulher"], { x: 88, y: 352, size: 96, weight: 800, gap: 1.05 })}
      <rect x="92" y="478" width="96" height="6" rx="3" fill="#f05266"/>
      ${lines(
        ["Quando o sangramento não é normal: desafios", "na abordagem das mulheres com distúrbios", "hemorrágicos."],
        { x: 92, y: 538, size: 31, fill: "#fde7f1", gap: 1.35 },
      )}
      ${pill(92, 680, "25 NOV · 18H30", { bg: "#ffffff", fill: "#8e1f54", size: 26, h: 56 })}
      ${pill(420, 680, "ZOOM · INSCRIÇÃO GRATUITA", { size: 22, h: 56 })}
      ${lines(["Palestrante: Feliciano Mangovo", "Médico especialista em Hematologia e TMO"], {
        x: 92, y: 796, size: 24, fill: "#f7c9dd", gap: 1.4,
      })}
    `,
  });

  await banner({
    poster: "ref-benguela.jpg",
    out: "banner-seminario.jpg",
    gradient: [["#071d3d", 0.97], ["#0b3f7a", 0.93], ["#0965b2", 0.9]],
    overlay: `
      ${drop(800, 250, 1.3, "#b41527")}
      ${pill(92, 200, "SEMINÁRIO DE FORMAÇÃO")}
      ${lines(["Hematologia"], { x: 88, y: 340, size: 100, weight: 800 })}
      ${lines(["Benguela 2026"], { x: 92, y: 430, size: 70, weight: 300, style: "italic", fill: "#ffd2d8" })}
      ${lines(["De 03 a 06 de Novembro"], { x: 92, y: 508, size: 36, weight: 700, fill: "#ffffff" })}
      ${lines(["Capacitação em Diagnóstico e Manejo da Hemofilia", "e outras coagulopatias"], {
        x: 92, y: 572, size: 30, fill: "#d7e8fb", gap: 1.35,
      })}
      ${pill(92, 664, "DIAGNOSTICAR É CUIDAR!", { bg: "#b41527", size: 26, h: 58 })}
      ${lines(["Hospital Geral de Benguela", "+244 923 875 181 / 924 192 969"], {
        x: 92, y: 790, size: 25, fill: "#bcd6f3", gap: 1.4,
      })}
    `,
  });
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
