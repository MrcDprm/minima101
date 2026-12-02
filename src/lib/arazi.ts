import type { AraziVerisi } from '@/components/sahneler/AraziSahnesi.tsx';
import type { AraziTanimi } from './konu.ts';

const ORNEK = 160;

// Konunun fonksiyonunu eşit aralıklarla örnekler; sayfa bu sayıları sahneye gönderir.
export function araziOrnekle(t: AraziTanimi): AraziVerisi {
  return {
    wMin: t.wMin,
    wMax: t.wMax,
    yMax: t.yMax,
    bayrak: t.bayrak ?? true,
    hedef: t.hedef ?? 'dip',
    ornekler: Array.from({ length: ORNEK + 1 }, (_, i) => t.f(t.wMin + ((t.wMax - t.wMin) * i) / ORNEK)),
  };
}
