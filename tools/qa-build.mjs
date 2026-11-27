import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const generated = ['index.html', 'public/enquiry.html'].map((file) => [file, readFileSync(file)]);
const run = (args, env = process.env) =>
  execFileSync(process.execPath, args, { stdio: 'inherit', env });
try {
  run(['node_modules/typescript/bin/tsc', '--noEmit']);
  for (const mode of ['netlify', 'preview']) {
    const environment = {
      ...process.env,
      VITE_REQUEST_ENDPOINT: '',
      VITE_NETLIFY_FORMS: String(mode === 'netlify'),
    };
    run(['tools/prerender.mjs', 'production'], environment);
    run(['node_modules/vite/bin/vite.js', 'build', '--outDir', `.qa/${mode}`], environment);
  }
} finally {
  for (const [file, content] of generated) writeFileSync(file, content);
}
