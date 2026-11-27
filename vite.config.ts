import { defineConfig } from 'vite';
import { copyFile, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { distribute } from './tools/metadata.mjs';
import { renderHome } from './tools/document.mjs';

export default defineConfig({
  plugins: [
    {
      name: 'edition-documents',
      transformIndexHtml: {
        order: 'pre',
        async handler(html, context) {
          if (context.server && context.filename.endsWith('/index.html'))
            return renderHome(context.server);
          return context.filename.endsWith('/index.html')
            ? readFile('.generated/index.html', 'utf8')
            : html;
        },
      },
      configureServer(server) {
        server.middlewares.use('/enquiry.html', async (_req, res, next) => {
          try {
            res.setHeader('Content-Type', 'text/html;charset=utf-8');
            const { renderSheet } = await server.ssrLoadModule('/src/render.tsx');
            res.end(renderSheet());
          } catch (error) {
            next(error);
          }
        });
      },
    },
    {
      name: 'edition-distribution',
      apply: 'build',
      async writeBundle(options) {
        await copyFile('.generated/enquiry.html', join(options.dir!, 'enquiry.html'));
        await distribute(
          options.dir!,
          JSON.parse(await readFile('.generated/variants.json', 'utf8')),
        );
      },
    },
  ],
});
