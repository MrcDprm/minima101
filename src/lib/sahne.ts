import type { AraziVerisi } from '@/components/sahneler/AraziSahnesi.tsx';
import { araziOrnekle } from './arazi.ts';
import type { DuzlemTanimi, SahneTanimi } from './konu.ts';

// Sahne tanımının sayfaya gönderilebilen hali: fonksiyonlar örneklenir, geri kalan olduğu gibi gider.
export type SahneVerisi = { readonly tur: 'arazi'; readonly arazi: AraziVerisi } | { readonly tur: 'duzlem'; readonly duzlem: DuzlemTanimi };

export function sahneVerisi(t: SahneTanimi): SahneVerisi {
  return t.tur === 'arazi' ? { tur: 'arazi', arazi: araziOrnekle(t.arazi) } : { tur: 'duzlem', duzlem: t.duzlem };
}
