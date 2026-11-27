import { createServer } from 'vite';
import { mkdir, writeFile } from 'node:fs/promises';
import { renderHome } from './document.mjs';
import { metadata } from './metadata.mjs';
import { makeCards } from './social.mjs';
const server = await createServer({
  mode: process.argv[2] || 'development',
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: 'custom',
});
try {
  const { renderSheet } = await server.ssrLoadModule('/src/render.tsx');
  const content = await server.ssrLoadModule('/src/content.ts');
  if (process.argv[2] === 'production') await makeCards(content);
  await mkdir('.generated', { recursive: true });
  await writeFile(
    '.generated/variants.json',
    JSON.stringify(
      content.editions.map((selection) => [
        content.code(selection),
        metadata(content, selection, true),
      ]),
    ),
  );
  const home = await renderHome(server),
    sheet = renderSheet();
  await writeFile('.generated/index.html', home);
  await writeFile('.generated/enquiry.html', sheet);
  if (process.argv.includes('--snapshot')) {
    await writeFile('index.html', home);
    await writeFile('public/enquiry.html', sheet);
  }
} finally {
  await server.close();
}
