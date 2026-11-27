import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';

export async function makeCards({ editions, code, proof, finishNames, price, money }) {
  await mkdir('public/og', { recursive: true });
  for (const selection of editions) {
    const ref = code(selection);
    const design = Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><defs><linearGradient id="s"><stop stop-color="#111512"/><stop offset="1" stop-color="#2c392f"/></linearGradient></defs><rect width="1200" height="630" fill="url(#s)"/><rect x="27" y="27" width="1146" height="576" fill="none" stroke="#756f5b"/><g fill="#ede5d1"><text x="64" y="87" font-family="serif" font-size="18" letter-spacing="5">HALDEN &amp; VOSS</text><text x="62" y="257" font-family="serif" font-size="84">Calibre 01</text><text x="62" y="339" font-family="serif" font-style="italic" font-size="84" fill="#d6bf94">Tourbillon</text><g font-family="sans-serif" font-size="20"><text x="65" y="438">${ref}</text><text x="65" y="482" font-size="17">${finishNames(selection)}</text><text x="65" y="548" font-size="17">EDITION OF 88    ·    ${money(price(selection))} USD</text></g></g></svg>`,
    );
    const watch = await sharp(`public${proof(selection)}`)
      .resize(610, 610)
      .png()
      .toBuffer();
    await sharp(design)
      .composite([{ input: watch, left: 565, top: 10 }])
      .jpeg({ quality: 86, mozjpeg: true })
      .toFile(`public/og/${ref}.jpg`);
  }
}
