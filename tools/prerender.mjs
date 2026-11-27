import { createServer } from 'vite';
import { readFile, writeFile } from 'node:fs/promises';
const server = await createServer({
  mode: process.argv[2] || 'development',
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: 'custom',
});
try {
  const { render, renderSheet } = await server.ssrLoadModule('/src/render.tsx');
  const shell = await readFile('shell.html', 'utf8');
  await writeFile('index.html', shell.replace('<!--edition-->', render()));
  await writeFile('public/enquiry.html', renderSheet());
} finally {
  await server.close();
}
