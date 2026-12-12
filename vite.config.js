import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

function collectFiles(dir, baseDir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const results = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(full, baseDir));
    } else {
      const rel = '/' + path.relative(baseDir, full).replace(/\\/g, '/');
      if (rel !== '/sw.js') results.push(rel);
    }
  }
  return results;
}

function g2r2PwaPlugin() {
  return {
    name: 'g2r2-pwa-sw-generator',
    closeBundle() {
      const distDir = path.resolve(__dirname, 'dist');
      const swPath = path.join(distDir, 'sw.js');
      if (!fs.existsSync(distDir) || !fs.existsSync(swPath)) return;
      const assets = ['/', ...collectFiles(distDir, distDir)];
      const uniqueAssets = Array.from(new Set(assets));
      const buildStamp = Date.now().toString(36);
      const swSource = fs.readFileSync(swPath, 'utf8');
      const updated = swSource
        .replace(
          /const CACHE_NAME = '.*?';/,
          `const CACHE_NAME = 'g2r2-folks-${buildStamp}';`
        )
        .replace(
          /const PRECACHE_URLS = \[[\s\S]*?\];/,
          `const PRECACHE_URLS = ${JSON.stringify(uniqueAssets, null, 2)};`
        );
      fs.writeFileSync(swPath, updated, 'utf8');
    },
  };
}

export default defineConfig({
  plugins: [react(), g2r2PwaPlugin()],
});
