import type { SceneState, Value } from '@root101/cekirdek';
import type { SahneVerisi } from '@/lib/sahne.ts';
import AraziSahnesi from './AraziSahnesi.tsx';
import DuzlemSahnesi from './DuzlemSahnesi.tsx';
import CarkSahnesi from './CarkSahnesi.tsx';
import GrafikSahnesi from './GrafikSahnesi.tsx';
import LabirentSahnesi from './LabirentSahnesi.tsx';
import TezgahSahnesi from './TezgahSahnesi.tsx';

interface Props {
  readonly sahne: SahneVerisi;
  readonly frame: SceneState;
  readonly baslik: string;
  readonly etiketler: Readonly<Record<string, string>>;
  readonly degerler: Readonly<Record<string, Value | undefined>>;
  readonly dil: 'tr' | 'en';
  readonly dar?: boolean;
}

// Konunun sahne türüne göre doğru çizimi seçer.
export default function Sahne({ sahne, frame, baslik, etiketler, degerler, dil, dar = false }: Props) {
  if (sahne.tur === 'arazi') return <AraziSahnesi arazi={sahne.arazi} frame={frame} baslik={baslik} etiketler={etiketler} dar={dar} />;
  if (sahne.tur === 'tezgah') return <TezgahSahnesi frame={frame} baslik={baslik} etiketler={etiketler} dil={dil} />;
  if (sahne.tur === 'labirent') return <LabirentSahnesi frame={frame} baslik={baslik} dar={dar} />;
  if (sahne.tur === 'carklar') return <CarkSahnesi frame={frame} baslik={baslik} etiketler={etiketler} degerler={degerler} dil={dil} />;
  if (sahne.tur === 'grafik') return <GrafikSahnesi frame={frame} baslik={baslik} etiketler={etiketler} degerler={degerler} dil={dil} />;
  return <DuzlemSahnesi duzlem={sahne.duzlem} frame={frame} baslik={baslik} etiketler={etiketler} degerler={degerler} dil={dil} dar={dar} />;
}
