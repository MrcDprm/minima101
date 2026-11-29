import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import { defineConfig } from 'astro/config';
import { cizimAlias } from './cizim-yolu.mjs';

export default defineConfig({
  site: 'https://minima101.miracdeprem.com',
  integrations: [react(), mdx()],
  // Shiki satır içi stil üretir ve CSP'ye takılır; kod paneli kendi bileşenimizle çizilir.
  markdown: { syntaxHighlight: false },
  // Küçük yazı tipi dosyaları da ayrı dosya olarak çıkar; data: adresine gömülürse CSP'nin
  // font-src 'self' kuralına takılır.
  vite: { build: { assetsInlineLimit: 0 }, resolve: { alias: [cizimAlias] } },
  security: {
    // Astro her sayfanın script ve stil özetlerini meta etiketine yazar; geri kalan kaynaklar
    // yalnızca sitenin kendisinden gelir. Satır içi style özniteliği bu yüzden kullanılmaz.
    csp: {
      directives: [
        "default-src 'self'",
        "img-src 'self' data:",
        "font-src 'self'",
        "connect-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ],
    },
  },
});
