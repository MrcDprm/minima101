import type { SceneState, Value } from '@root101/cekirdek';
import type { TutamacYeri } from '@/lib/donusum.ts';
import type { SahneVerisi } from '@/lib/sahne.ts';
import type { SecimBilgisi } from '@/lib/secim.ts';
import type { UiMetni } from '@/i18n/ui.ts';
import AgacSahnesi from './AgacSahnesi.tsx';
import AgSahnesi from './AgSahnesi.tsx';
import AraziSahnesi from './AraziSahnesi.tsx';
import DuzlemSahnesi from './DuzlemSahnesi.tsx';
import CarkSahnesi from './CarkSahnesi.tsx';
import GrafikSahnesi from './GrafikSahnesi.tsx';
import HaritaSahnesi from './HaritaSahnesi.tsx';
import LabirentSahnesi, { labirentSecimi } from './LabirentSahnesi.tsx';
import PikselSahnesi from './PikselSahnesi.tsx';
import TezgahSahnesi from './TezgahSahnesi.tsx';
import VeriSahnesi from './VeriSahnesi.tsx';
import YuzeySahnesi from './YuzeySahnesi.tsx';

interface Props {
  readonly sahne: SahneVerisi;
  readonly frame: SceneState;
  readonly baslik: string;
  readonly etiketler: Readonly<Record<string, string>>;
  readonly degerler: Readonly<Record<string, Value | undefined>>;
  readonly dil: 'tr' | 'en';
  readonly dar?: boolean;
  // Sahnenin üstündeki tutamaçlar; düzlem ve veri sahneleri etiketlerini bunların dışına yazar.
  readonly tutamaclar?: readonly TutamacYeri[];
  readonly secim?: string | null;
  readonly onSec?: ((id: string | null) => void) | undefined;
  // Seçili kalem ve kalemle dokunulan parça; yalnızca kalemi olan konularda.
  readonly kalem?: string | null;
  readonly onBoya?: ((id: string) => void) | undefined;
}

// Seçilebilir parçası olan sahneler için seçimin bilgisi; diğer sahnelerde seçim yoktur.
export function secimBilgisi(sahne: SahneVerisi, frame: SceneState, secim: string | null, ui: UiMetni, dil: 'tr' | 'en'): SecimBilgisi | null {
  if (!secim) return null;
  if (sahne.tur === 'labirent') return labirentSecimi(frame, secim, sahne.sayi, ui, dil);
  return null;
}

export const secilebilirMi = (sahne: SahneVerisi): boolean => sahne.tur === 'labirent';

// Konunun sahne türüne göre doğru çizimi seçer.
export default function Sahne({ sahne, frame, baslik, etiketler, degerler, dil, dar = false, tutamaclar = [], secim = null, onSec, kalem = null, onBoya }: Props) {
  if (sahne.tur === 'arazi') return <AraziSahnesi arazi={sahne.arazi} frame={frame} baslik={baslik} etiketler={etiketler} dar={dar} />;
  if (sahne.tur === 'veri') {
    return <VeriSahnesi veri={sahne.veri} frame={frame} baslik={baslik} etiketler={etiketler} degerler={degerler} dil={dil} dar={dar} tutamaclar={tutamaclar} kalem={kalem} onBoya={onBoya} />;
  }
  if (sahne.tur === 'piksel') return <PikselSahnesi frame={frame} baslik={baslik} etiketler={etiketler} degerler={degerler} dil={dil} kalem={kalem} onBoya={onBoya} />;
  if (sahne.tur === 'ag') return <AgSahnesi frame={frame} baslik={baslik} etiketler={etiketler} degerler={degerler} dil={dil} />;
  if (sahne.tur === 'tezgah') return <TezgahSahnesi frame={frame} baslik={baslik} etiketler={etiketler} dil={dil} />;
  if (sahne.tur === 'labirent') return <LabirentSahnesi frame={frame} baslik={baslik} dar={dar} secim={secim} onSec={onSec} kalem={kalem} onBoya={onBoya} />;
  if (sahne.tur === 'agac') return <AgacSahnesi frame={frame} baslik={baslik} etiketler={etiketler} dar={dar} />;
  if (sahne.tur === 'harita') return <HaritaSahnesi frame={frame} baslik={baslik} etiketler={etiketler} dar={dar} kalem={kalem} onBoya={onBoya} />;
  if (sahne.tur === 'carklar') return <CarkSahnesi frame={frame} baslik={baslik} etiketler={etiketler} degerler={degerler} dil={dil} />;
  if (sahne.tur === 'yuzey') return <YuzeySahnesi yuzey={sahne.yuzey} frame={frame} baslik={baslik} etiketler={etiketler} degerler={degerler} dil={dil} />;
  if (sahne.tur === 'grafik') return <GrafikSahnesi frame={frame} baslik={baslik} etiketler={etiketler} degerler={degerler} dil={dil} />;
  return <DuzlemSahnesi duzlem={sahne.duzlem} frame={frame} baslik={baslik} etiketler={etiketler} degerler={degerler} dil={dil} dar={dar} tutamaclar={tutamaclar} />;
}
