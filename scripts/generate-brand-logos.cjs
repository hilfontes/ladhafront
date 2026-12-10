// Gera os logótipos da marca a partir do logótipo oficial (fundo branco).
// Uso (na pasta frontend):
//   node scripts/generate-brand-logos.cjs ../ladha_logo.png public/brand
// Produz: ladha-logo.png (fundo branco), ladha-logo-transparent.png,
//         ladha-mark.png e ladha-mark-transparent.png (só o mapa com a gota).
const sharp = require("sharp");
const path = require("path");

const [, , source, outDir] = process.argv;

/** "Color to alpha" do branco: mantém o anti-aliasing das margens. */
async function whiteToAlpha(input) {
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    const alpha = Math.max(255 - r, 255 - g, 255 - b) / 255;
    if (alpha === 0) {
      data[i + 3] = 0;
      continue;
    }
    for (let c = 0; c < 3; c += 1) {
      data[i + c] = Math.round(Math.min(255, Math.max(0, (data[i + c] - 255 * (1 - alpha)) / alpha)));
    }
    data[i + 3] = Math.round(alpha * 255);
  }
  return sharp(data, { raw: info }).png();
}

/** Largura do mapa (até à primeira coluna toda branca depois dele). */
async function markWidth(input) {
  const { data, info } = await sharp(input).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const isWhiteColumn = (x) => {
    for (let y = 0; y < info.height; y += 1) {
      const i = (y * info.width + x) * 3;
      if (data[i] < 235 || data[i + 1] < 235 || data[i + 2] < 235) return false;
    }
    return true;
  };
  let x = 0;
  while (x < info.width && isWhiteColumn(x)) x += 1; // margem esquerda
  while (x < info.width && !isWhiteColumn(x)) x += 1; // mapa
  return x;
}

(async () => {
  const meta = await sharp(source).metadata();
  await sharp(source).flatten({ background: "#ffffff" }).png().toFile(path.join(outDir, "ladha-logo.png"));
  await (await whiteToAlpha(await sharp(source).flatten({ background: "#ffffff" }).png().toBuffer())).toFile(
    path.join(outDir, "ladha-logo-transparent.png"),
  );

  const width = await markWidth(source);
  const cropped = await sharp(source)
    .flatten({ background: "#ffffff" })
    .extract({ left: 0, top: 0, width: Math.min(width + 4, meta.width), height: meta.height })
    .png()
    .toBuffer();
  const mark = await sharp(cropped).trim({ background: "#ffffff", threshold: 10 }).png().toBuffer();
  const markMeta = await sharp(mark).metadata();
  const side = Math.max(markMeta.width, markMeta.height) + 8;
  const square = await sharp(mark)
    .extend({
      top: Math.floor((side - markMeta.height) / 2),
      bottom: Math.ceil((side - markMeta.height) / 2),
      left: Math.floor((side - markMeta.width) / 2),
      right: Math.ceil((side - markMeta.width) / 2),
      background: "#ffffff",
    })
    .png()
    .toBuffer();
  await sharp(square).toFile(path.join(outDir, "ladha-mark.png"));
  await (await whiteToAlpha(square)).toFile(path.join(outDir, "ladha-mark-transparent.png"));
  console.log(`ok: logo ${meta.width}x${meta.height}, marca ${side}x${side}`);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
