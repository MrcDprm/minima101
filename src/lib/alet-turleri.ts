import { YAPRAK_BOY, YAPRAK_Y, yaprakX } from '@/components/sahneler/AgacSahnesi.tsx';
import { HUCRE } from '@/components/sahneler/TezgahSahnesi.tsx';
import { esitMi, type Alet } from './konu.ts';
import { YAPRAK, yaprakGirdisi } from './oyun-agaci.ts';

// Matris tezgahında bir hücre: tıklanınca değeri sağ panelde açılır, yazılarak ya da ok tuşlarıyla değişir.
// Hücre yalnızca matris çizilmişken ve içindeki sayı girdinin değeriyken tutulur.
export function hucreAleti(matris: string, i: number, j: number, girdi: string): Alet {
  return {
    id: `${matris}-${i}${j}`,
    girdiler: [girdi],
    yon: 'yok',
    yer: (g, frame) => {
      const m = frame[matris];
      const v = m?.[`v${i}${j}`];
      const x = m?.['x'];
      const y = m?.['y'];
      if (typeof v !== 'number' || typeof x !== 'number' || typeof y !== 'number' || !esitMi(v, g[girdi] ?? Number.NaN)) return null;
      return {
        x: x + (j + 0.5) * HUCRE.genislik,
        y: y + (i + 0.5) * HUCRE.yukseklik,
        genislik: HUCRE.genislik,
        yukseklik: HUCRE.yukseklik,
      };
    },
    tasi: () => ({}),
  };
}

// Oyun ağacının yaprakları: tıklanınca puanı sağ panelde açılır. Yaprak ağaç çizilmişken ve puanı girdinin
// değeriyken tutulur; budanmış yaprak da değiştirilebilir, çünkü puanı değişince budama da değişebilir.
export const yaprakAletleri: readonly Alet[] = Array.from({ length: YAPRAK }, (_, i) => ({
  id: `yaprak-${i}`,
  girdiler: [yaprakGirdisi(i)],
  yon: 'yok' as const,
  yer: (g, frame) => {
    const v = frame[`y-${i}`]?.['v'];
    if (typeof v !== 'number' || !esitMi(v, g[yaprakGirdisi(i)] ?? Number.NaN)) return null;
    return { x: yaprakX(i), y: YAPRAK_Y, genislik: YAPRAK_BOY.w + 8, yukseklik: YAPRAK_BOY.h + 8 };
  },
  tasi: () => ({}),
}));
