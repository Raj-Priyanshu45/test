import { readFile } from 'node:fs/promises';
import { metadata } from './metadata.mjs';

export async function renderHome(server) {
  const [{ render }, content, shell] = await Promise.all([
    server.ssrLoadModule('/src/render.tsx'),
    server.ssrLoadModule('/src/content.ts'),
    readFile('shell.html', 'utf8'),
  ]);
  return shell
    .replace('<!--metadata-->', metadata(content, content.standard))
    .replace('<!--edition-->', render());
}
