import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import { cizimAlias } from './cizim-yolu.mjs';

export default defineConfig({
  resolve: {
    alias: [cizimAlias, { find: '@', replacement: fileURLToPath(new URL('./src', import.meta.url)) }],
  },
  test: {
    include: ['tests/**/*.test.ts', 'packages/**/test/**/*.test.ts'],
  },
});
