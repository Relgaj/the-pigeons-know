// Bundles the Anoma SDK (wasm included) into docs/sdk.js, so the game never needs a CDN.
import { build } from 'esbuild';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const inlineWasm = {
  name: 'inline-wasm',
  setup(b) {
    b.onLoad({ filter: /@anomaorg.*\.js$/ }, async a => {
      let code = await readFile(a.path, 'utf8');
      for (const m of [...code.matchAll(/new URL\(["']([^"']+\.wasm)["'],\s*import\.meta\.url\)/g)]) {
        const wasm = await readFile(path.resolve(path.dirname(a.path), m[1]));
        code = code.replace(m[0], `Uint8Array.from(atob("${wasm.toString('base64')}"), c => c.charCodeAt(0))`);
      }
      return { contents: code, loader: 'js' };
    });
  }
};
await build({ entryPoints: ['src/sdk.js'], outfile: 'docs/sdk.js', bundle: true, minify: true, format: 'iife', platform: 'browser', plugins: [inlineWasm], logLevel: 'info' });
