import sharp from "sharp";
const src = process.argv[2];
const jobs = [
  ["mcp-claude_ai_Custom_Hugging_Face-blob-1794157254233-n14i2e.webp", "public/images/hero-crystal.webp", 1100, 88],
  ["mcp-claude_ai_Custom_Hugging_Face-blob-1794157265274-qpncm3.webp", "public/images/games/moba.webp", 900, 80],
  ["mcp-claude_ai_Custom_Hugging_Face-blob-1794157276348-hkxx88.webp", "public/images/games/battle-royale.webp", 900, 80],
  ["mcp-claude_ai_Custom_Hugging_Face-blob-1794157286817-gv4zlg.webp", "public/images/games/tactical.webp", 900, 80],
  ["mcp-claude_ai_Custom_Hugging_Face-blob-1794157301112-h2ro6g.webp", "public/images/games/fantasy.webp", 900, 80],
  ["mcp-claude_ai_Custom_Hugging_Face-blob-1794157312336-tbfw9i.webp", "public/images/banners/gems.webp", 2000, 80],
  ["mcp-claude_ai_Custom_Hugging_Face-blob-1794157323678-j0ji2h.webp", "public/images/banners/neon-city.webp", 2000, 80],
  ["mcp-claude_ai_Custom_Hugging_Face-blob-1794157334265-rqsjq3.webp", "public/images/events/treasure.webp", 1200, 80],
];
for (const [file, out, width, quality] of jobs) {
  const info = await sharp(`${src}/${file}`).resize({ width, withoutEnlargement: true }).webp({ quality }).toFile(out);
  console.log(out, info.width + "x" + info.height, Math.round(info.size / 1024) + "KB");
}
