import { findOverlaps, outOfView, rectPolygon, resolveStates, strokeParts, type Shape, type Vec2 } from '@root101/cekirdek';
import { describe, expect, it } from 'vitest';
import {
  araziYerlesimi,
  bayrakYeri,
  BOLGE,
  DAR_PENCERE,
  kameraX,
  ETIKET_YUKSEKLIGI,
  fonksiyonOf,
  OK_KAYMASI,
  olcekOf,
  SAHNE,
  TOP_YARICAP,
} from '@/components/sahneler/AraziSahnesi.tsx';
import { araziOrnekle } from '@/lib/arazi';
import { YAZILMIS } from '@/lib/katalog';
import { varsayilanGirdi } from '@/lib/konu';

// Yazı genişliği tahmini: 13 piksel italik etiket için karakter başına 0,62 em. Gerçek yazı tipiyle ölçüm
// sahne türleri çoğalınca çekirdeğe taşınacak; bu tahmin bilerek geniş tutuldu.
const yaziKutusu = (ortaX: number, y: number, metin: string, boy = 13) => {
  const genislik = metin.length * boy * 0.62;
  return rectPolygon({ x: ortaX - genislik / 2, y: y - boy, width: genislik, height: boy * 1.3 });
};

const kutu = (b: { x: number; y: number; genislik: number; yukseklik: number }) =>
  rectPolygon({ x: b.x, y: b.y, width: b.genislik, height: b.yukseklik });

const daire = (x: number, y: number, r: number): Vec2[] =>
  Array.from({ length: 16 }, (_, i) => [x + r * Math.cos((i * Math.PI) / 8), y + r * Math.sin((i * Math.PI) / 8)] as Vec2);

const araziKonulari = YAZILMIS.flatMap((y) => (y.konu.sahne.tur === 'arazi' ? [{ ...y, tanim: y.konu.sahne.arazi }] : []));

describe.each(araziKonulari.map((y) => [y.yol, y] as const))('%s sahnesi', (_, { konu, tanim }) => {
  const arazi = araziOrnekle(tanim);
  const o = olcekOf(arazi);
  const f = fonksiyonOf(arazi);
  let dip = 0;
  arazi.ornekler.forEach((v, i) => {
    if (v < (arazi.ornekler[dip] ?? Infinity)) dip = i;
  });
  const { fx, fy } = bayrakYeri(o, f, arazi.wMin + ((arazi.wMax - arazi.wMin) * dip) / (arazi.ornekler.length - 1));

  // Varsayılan girdi ve her girdinin uç değerleri ile birkaç ara değer.
  const girdiler = [varsayilanGirdi(konu)];
  for (const g of konu.girdiler) {
    for (let k = 0; k <= 10; k++) girdiler.push({ ...varsayilanGirdi(konu), [g.id]: g.min + ((g.max - g.min) * k) / 10 });
  }

  it('hiçbir adımda ok, top, bayrak, etiketler ve bölgeler üst üste binmez', () => {
    for (const girdi of girdiler) {
      const durumlar = resolveStates(konu.uret(girdi).timeline);
      durumlar.forEach((d, i) => {
        const { merkez, teget, okUcu, isaretler } = araziYerlesimi(o, f, d);
        const sekiller: Shape[] = [];
        if (d['grafik']) sekiller.push({ id: 'grafik', parts: [kutu(BOLGE.grafik)] });
        if (tanim.bayrak !== false) {
          // Top dibe varınca bayrağın yanına gelir; bu sahnenin anlamıdır, top ile bayrak direği çakışabilir.
          sekiller.push(
            { id: 'bayrak', parts: [rectPolygon({ x: fx - 1, y: fy - 52, width: 29, height: 52 })], allow: ['top'] },
            { id: 'bayrak-etiketi', parts: [yaziKutusu(fx, fy - ETIKET_YUKSEKLIGI, 'en düşük kayıp')] },
          );
        }
        // İşaretli noktaların etiketleri noktanın sol üstünde, sağa hizalı yazılır.
        for (const n of isaretler) {
          const metin = n.etiket.toUpperCase();
          const genislik = metin.length * 15 * 0.62;
          const x = n.sag ? n.x + 10 : n.x - 10 - genislik;
          sekiller.push({ id: `etiket-${n.id}`, parts: [rectPolygon({ x, y: n.y - 27, width: genislik, height: 19 })] });
        }
        if (merkez) sekiller.push({ id: 'top', parts: [daire(merkez.x, merkez.y, TOP_YARICAP + 1)] });
        if (teget && okUcu) {
          sekiller.push({
            id: 'ok',
            parts: [
              ...strokeParts([[teget.x1, teget.y1], [teget.x2, teget.y2]], 3),
              daire(teget.x2, teget.y2, 9),
              daire(teget.x1, teget.y1, 9),
            ],
          });
        }
        const cakisan = findOverlaps(sekiller);
        expect(cakisan, `girdi ${JSON.stringify(girdi)}, adım ${i + 1}`).toEqual([]);
        expect(outOfView(sekiller, SAHNE.genislik, SAHNE.yukseklik), `girdi ${JSON.stringify(girdi)}, adım ${i + 1}`).toEqual([]);
      });
    }
  });

  it('telefonda kamera, görünen top ve bayrağı pencerenin içinde tutar', () => {
    for (const girdi of girdiler) {
      for (const d of resolveStates(konu.uret(girdi).timeline)) {
        const { merkez } = araziYerlesimi(o, f, d);
        const vx = kameraX(merkez?.x ?? null, fx);
        expect(vx).toBeGreaterThanOrEqual(0);
        expect(vx + DAR_PENCERE.genislik).toBeLessThanOrEqual(SAHNE.genislik);
        if (merkez) {
          expect(merkez.x - TOP_YARICAP, JSON.stringify(girdi)).toBeGreaterThanOrEqual(vx);
          expect(merkez.x + TOP_YARICAP, JSON.stringify(girdi)).toBeLessThanOrEqual(vx + DAR_PENCERE.genislik);
          expect(merkez.y - TOP_YARICAP).toBeGreaterThanOrEqual(DAR_PENCERE.y);
        }
      }
    }
  });

  it('ok topun dışında kalacak kadar uzakta', () => {
    expect(OK_KAYMASI - TOP_YARICAP).toBeGreaterThan(8);
  });
});
