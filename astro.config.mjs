import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://minima101.miracdeprem.com',
  integrations: [react(), mdx()],
  // Küçük yazı tipi dosyaları da ayrı dosya olarak çıkar; data: adresine gömülürse CSP'nin
  // font-src 'self' kuralına takılır.
  vite: { build: { assetsInlineLimit: 0 } },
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
