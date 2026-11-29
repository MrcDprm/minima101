import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { konuMetniSemasi } from './lib/metin-semasi.ts';

// Konuların dil dosyaları: icerik/<ünite>/<konu>/<dil>.mdx
const konuMetinleri = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './icerik' }),
  schema: konuMetniSemasi,
});

export const collections = { konuMetinleri };
