import { findOverlaps, outOfView, rectPolygon, resolveStates, type Shape } from '@root101/cekirdek';
import { describe, expect, it } from 'vitest';
import { ALAN, grafikYerlesimi, SAHNE } from '@/components/sahneler/GrafikSahnesi.tsx';
import { YAZILMIS } from '@/lib/katalog';
import { varsayilanGirdi } from '@/lib/konu';

const grafikKonulari = YAZILMIS.filter((y) => y.konu.sahne.tur === 'grafik');

describe.each(grafikKonulari.map((y) => [y.yol, y] as const))('%s grafiği', (_, { konu }) => {
  const girdiler = [varsayilanGirdi(konu)];
  for (const g of konu.girdiler) {
    for (let k = 0; k <= 6; k++) girdiler.push({ ...varsayilanGirdi(konu), [g.id]: g.min + ((g.max - g.min) * k) / 6 });
  }

  it('çentik yazıları birbirine binmez, çubuklar alanın içinde, her şey sahnede', () => {
    for (const girdi of girdiler) {
      resolveStates(konu.uret(girdi).timeline).forEach((d, i) => {
        const y = grafikYerlesimi(d);
        const yer = `girdi ${JSON.stringify(girdi)}, adım ${i + 1}`;
        // Çentik yazısı: 11 piksel Martian Mono için karakter başına 0,68 em, iki yanda birer piksel pay.
        const centikler: Shape[] = y.centikler.map((c) => {
          const genislik = String(c.deger).length * 11 * 0.68 + 2;
          return { id: `centik-${c.deger}`, parts: [rectPolygon({ x: c.x - genislik / 2, y: ALAN.y + ALAN.yukseklik + 8, width: genislik, height: 13 })] };
        });
        expect(findOverlaps(centikler), yer).toEqual([]);
        expect(outOfView(centikler, SAHNE.genislik, SAHNE.yukseklik), yer).toEqual([]);
        for (const c of y.cubuklar) {
          expect(c.y, `${yer}: ${c.id}`).toBeGreaterThanOrEqual(ALAN.y - 0.5);
          expect(c.x, `${yer}: ${c.id}`).toBeGreaterThanOrEqual(ALAN.x - 0.5);
          expect(c.x + c.genislik, `${yer}: ${c.id}`).toBeLessThanOrEqual(ALAN.x + ALAN.genislik + 0.5);
        }
      });
    }
  });
});
