import { fileURLToPath } from 'node:url';

// Çizim kütüphanesi bu repoya özeldir ve kaynağından okunur; site, testler ve tip kontrolü aynı yolu kullanır.
export const cizimAlias = {
  find: /^@minima101\/cizim$/,
  replacement: fileURLToPath(new URL('./packages/cizim/src/index.ts', import.meta.url)),
};
