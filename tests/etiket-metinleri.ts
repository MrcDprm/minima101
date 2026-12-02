import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { konuMetniSemasi } from '@/lib/metin-semasi';

// Sahne etiketlerinin iki dildeki metni; yazı kutusu uzun olan dile göre ölçülür.
export function etiketMetinleri(klasor: string): Record<string, string> {
  const uzun: Record<string, string> = {};
  for (const dil of ['tr', 'en']) {
    const ham = readFileSync(new URL(`../icerik/${klasor}/${dil}.mdx`, import.meta.url), 'utf8');
    const on = /^---\r?\n([\s\S]*?)\r?\n---/.exec(ham)?.[1] ?? '';
    for (const [k, v] of Object.entries(konuMetniSemasi.parse(parse(on)).etiketler)) if (v.length > (uzun[k]?.length ?? 0)) uzun[k] = v;
  }
  return uzun;
}
