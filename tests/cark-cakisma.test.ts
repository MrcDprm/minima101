import { findOverlaps, outOfView, rectPolygon, resolveStates, type Shape } from '@root101/cekirdek';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { carkYerlesimi, DIS_BOYU, SAHNE, yaziKutusu } from '@/components/sahneler/CarkSahnesi.tsx';
import { YAZILMIS } from '@/lib/katalog';
import { varsayilanGirdi } from '@/lib/konu';
import { konuMetniSemasi } from '@/lib/metin-semasi';

const carkKonulari = YAZILMIS.filter((y) => y.konu.sahne.tur === 'carklar');

describe.each(carkKonulari.map((y) => [y.yol, y] as const))('%s çarkları', (_, { konu, klasor }) => {
  const ham = readFileSync(new URL(`../icerik/${klasor}/tr.mdx`, import.meta.url), 'utf8');
  const metin = konuMetniSemasi.parse(parse(/^---\r?\n([\s\S]*?)\r?\n---/.exec(ham)?.[1] ?? ''));
  const hepsi = (k: 'min' | 'max') => Object.fromEntries(konu.girdiler.map((g) => [g.id, g[k]]));
  const girdiler = [varsayilanGirdi(konu), hepsi('min'), hepsi('max')];
  for (const g of konu.girdiler) girdiler.push({ ...varsayilanGirdi(konu), [g.id]: g.min }, { ...varsayilanGirdi(konu), [g.id]: g.max });

  it('çarklar ve yazılar sahnede kalır, yazılar birbirine ve çarklara binmez', () => {
    for (const girdi of girdiler) {
      resolveStates(konu.uret(girdi).timeline).forEach((d, i) => {
        const yer = `girdi ${JSON.stringify(girdi)}, adım ${i + 1}`;
        const { carklar } = carkYerlesimi(d, metin.etiketler, { ...d['deger'] }, 'tr');
        const sekiller: Shape[] = [];
        for (const c of carklar) {
          const r = c.r + DIS_BOYU;
          // Birbirine geçen çarkların dişleri iç içe girer; bu yüzden çarklar birbirine çakışabilir, yazılar çakışamaz.
          const daire = Array.from({ length: 24 }, (_, k) => [c.cx + r * Math.cos((k * Math.PI) / 12), c.cy + r * Math.sin((k * Math.PI) / 12)] as const);
          sekiller.push({ id: c.id, parts: [daire], allow: carklar.map((k) => k.id) });
          sekiller.push({ id: `yazi-${c.id}`, parts: [rectPolygon(yaziKutusu(c))] });
        }
        expect(findOverlaps(sekiller), yer).toEqual([]);
        expect(outOfView(sekiller, SAHNE.genislik, SAHNE.yukseklik), yer).toEqual([]);
      });
    }
  });
});
