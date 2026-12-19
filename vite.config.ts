import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

function offline(): Plugin {
  return {
    name: 'mathlab-offline',
    apply: 'build',
    writeBundle(options) {
      const out = options.dir ?? 'dist';
      const files = readdirSync(out, { recursive: true, withFileTypes: true })
        .filter(entry => entry.isFile() && entry.name !== 'sw.js')
        .map(entry => relative(out, join(entry.parentPath, entry.name)).replaceAll('\\', '/'))
        .sort();
      const hash = createHash('sha256');
      const worker = readFileSync(join(dirname(new URL(import.meta.url).pathname), 'src', 'worker.js'), 'utf8');
      hash.update(worker);
      for (const file of files) hash.update(file).update(readFileSync(join(out, file)));
      const header = `const version = ${JSON.stringify(hash.digest('hex').slice(0, 20))};\nconst files = ${JSON.stringify(files)};\n`;
      writeFileSync(join(out, 'sw.js'), header + worker);
    },
  };
}

export default defineConfig({ base: './', plugins: [offline()] });
