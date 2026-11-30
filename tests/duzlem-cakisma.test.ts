import { findOverlaps, rectPolygon, resolveStates, type Shape } from '@root101/cekirdek';
import { icinde } from '@neuron101/cizim';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { duzlemYerlesimi, etiketGenisligi, olcekOf, PENCERE, type Etiket } from '@/components/sahneler/DuzlemSahnesi.tsx';
import { YAZILMIS } from '@/lib/katalog';
import { uydur, varsayilanGirdi } from '@/lib/konu';
import { konuMetniSemasi } from '@/lib/metin-semasi';

function kutu(e: Etiket) {
  const genislik = etiketGenisligi(e.metin, e.boy);
  const x = e.hiza === 'start' ? e.x : e.hiza === 'end' ? e.x - genislik : e.x - genislik / 2;
  return { x, y: e.y - e.boy, width: genislik, height: e.boy * 1.3 };
}

const icerde = (r: { x: number; y: number; width: number; height: number }, p: { x: number; y: number; genislik: number; yukseklik: number }) =>
  r.x >= p.x && r.y >= p.y && r.x + r.width <= p.x + p.genislik && r.y + r.height <= p.y + p.yukseklik;

const duzlemKonulari = YAZILMIS.flatMap((y) => (y.konu.sahne.tur === 'duzlem' ? [{ ...y, tanim: y.konu.sahne.duzlem }] : []));

describe.each(duzlemKonulari.map((y) => [y.yol, y] as const))('%s sahnesi', (_, { konu, klasor, tanim }) => {
  const ham = readFileSync(new URL(`../icerik/${klasor}/tr.mdx`, import.meta.url), 'utf8');
  const metin = konuMetniSemasi.parse(parse(/^---\r?\n([\s\S]*?)\r?\n---/.exec(ham)?.[1] ?? ''));
  const o = olcekOf(tanim);

  // Varsayılan girdi ve her girdinin uçları ile ara değerleri.
  const girdiler = [varsayilanGirdi(konu)];
  for (const g of konu.girdiler) {
    for (let k = 0; k <= 8; k++) girdiler.push({ ...varsayilanGirdi(konu), [g.id]: g.min + ((g.max - g.min) * k) / 8 });
  }
  // Sahnede iki değeri birlikte taşıyan parçalar, örneğin bir vektörün ucu, her köşeye ve araya sürüklenebilir:
  // iki girdinin bütün eşleşmeleri de denenir.
  for (const a of konu.aletler ?? []) {
    const [g0, g1] = a.girdiler.map((id) => konu.girdiler.find((g) => g.id === id));
    if (!g0 || !g1) continue;
    for (let i = 0; i <= 4; i++) {
      for (let j = 0; j <= 4; j++) {
        girdiler.push({ ...varsayilanGirdi(konu), [g0.id]: uydur(g0, g0.min + ((g0.max - g0.min) * i) / 4), [g1.id]: uydur(g1, g1.min + ((g1.max - g1.min) * j) / 4) });
      }
    }
  }

  it.each([false, true])('etiketler birbirine binmez ve sahnede kalır, çizilen her şey düzlemde; telefon boyunda: %s', (dar) => {
    for (const girdi of girdiler) {
      const durumlar = resolveStates(konu.uret(girdi).timeline);
      durumlar.forEach((d, i) => {
        const yer = `girdi ${JSON.stringify(girdi)}, adım ${i + 1}`;
        const degerler = { ...d['deger'], ...d['hesap'] };
        const y = duzlemYerlesimi(tanim, d, metin.etiketler, degerler, 'tr', dar);
        const sekiller: Shape[] = y.etiketler.map((e) => ({ id: e.id, parts: [rectPolygon(kutu(e))] }));
        expect(findOverlaps(sekiller), yer).toEqual([]);
        for (const e of y.etiketler) expect(icerde(kutu(e), PENCERE), `${yer}: ${e.id} ${e.metin}`).toBe(true);
        for (const [id, v] of Object.entries(d)) {
          if (!/^(ok|nokta|kesik)-/.test(id)) continue;
          const x = v['x'];
          const yy = v['y'];
          if (typeof x === 'number' && typeof yy === 'number') expect(icinde(o, x, yy), `${yer}: ${id} (${x}, ${yy})`).toBe(true);
        }
      });
    }
  });
});
