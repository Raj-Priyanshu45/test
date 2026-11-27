import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const site = new URL(process.env.SITE_URL || 'https://halden-voss.example').origin;
const escape = (value) =>
  String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
export function metadata(content, selection, specific = false) {
  const ref = content.code(selection),
    url = site + (specific ? `/edition/${ref}/` : '/');
  const title = `Calibre 01 Tourbillon${specific ? ' · ' + ref : ''} — Halden & Voss`;
  const description = `A fictional independent watchmaker’s edition of 88 numbered, hand-wound tourbillons. ${content.finishNames(selection)}; ${content.money(content.price(selection))} USD.`;
  const image = `${site}/og/${ref}.jpg`;
  return (
    `<title>${escape(title)}</title>\n<meta name="description" content="${escape(description)}"><link rel="canonical" href="${url}"><link rel="manifest" href="/site.webmanifest">\n` +
    Object.entries({
      'og:type': 'product',
      'og:site_name': 'Halden & Voss',
      'og:title': title,
      'og:description': description,
      'og:url': url,
      'og:image': image,
      'og:image:width': '1200',
      'og:image:height': '630',
      'og:image:alt': `Calibre 01 · ${content.finishNames(selection)}`,
    })
      .map(([key, value]) => `<meta property="${key}" content="${escape(value)}">`)
      .join('\n') +
    Object.entries({
      'twitter:card': 'summary_large_image',
      'twitter:title': title,
      'twitter:description': description,
      'twitter:image': image,
    })
      .map(([key, value]) => `<meta name="${key}" content="${escape(value)}">`)
      .join('\n') +
    `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Product', name: 'Calibre 01 Tourbillon', sku: ref, description, brand: { '@type': 'Brand', name: 'Halden & Voss' }, image, url, material: content.choices[0].items[selection[0]], additionalProperty: [{ '@type': 'PropertyValue', name: 'Fictional list price (USD)', value: content.price(selection) }] }).replaceAll('<', '\\u003c')}</script>`
  );
}
export async function distribute(directory, variants) {
  const root = await readFile(join(directory, 'index.html'), 'utf8');
  const urls = [site + '/'];
  let redirects = '';
  for (const [ref, tags] of variants) {
    const relative = `/edition/${ref}/`;
    urls.push(site + relative);
    const folder = join(directory, relative);
    await mkdir(folder, { recursive: true });
    await writeFile(
      join(folder, 'index.html'),
      root.replace(/<!--meta-start-->[\s\S]*?<!--meta-end-->/, tags),
    );
    redirects += `/ ref=${ref} ${relative}index.html 200\n`;
  }
  await writeFile(join(directory, '_redirects'), redirects);
  await writeFile(
    join(directory, 'robots.txt'),
    `User-agent: *\nAllow: /\nSitemap: ${site}/sitemap.xml\n`,
  );
  await writeFile(
    join(directory, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((url) => `<url><loc>${url}</loc></url>`).join('')}</urlset>`,
  );
}
