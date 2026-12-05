import { resolveStates } from '@root101/cekirdek';
import { icinde } from '@neuron101/cizim';
import { describe, expect, it } from 'vitest';
import { duzlemYerlesimi, EKSEN_ADI_BOYU, GORUNUR, NOKTA_R, olcekOf } from '@/components/sahneler/DuzlemSahnesi.tsx';
import { YAZILMIS } from '@/lib/katalog';
import { uydur, varsayilanGirdi } from '@/lib/konu';
import { halkaOf } from '@/lib/tutamac';
import { daire, etiketSorunlari, okBasi, solukSorunlari, tutamaclarOf, yaziCizimi, type Cizim } from './etiket-denetimi';
import { dilMetinleri } from './etiket-metinleri';

const duzlemKonulari = YAZILMIS.flatMap((y) => (y.konu.sahne.tur === 'duzlem' ? [{ ...y, tanim: y.konu.sahne.duzlem }] : []));
const DURUMLAR = (['tr', 'en'] as const).flatMap((dil) => [false, true].map((dar) => [dil, dar] as const));

describe.each(duzlemKonulari.map((y) => [y.yol, y] as const))('%s sahnesi', (_, { konu, klasor, tanim }) => {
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

  it.each(DURUMLAR)('etiketler hiçbir şeye binmez ve sahnede kalır, çizilen her şey düzlemde, halkanın altındaki eksen adı soluklaşır; dil %s, telefon boyunda: %s', (dil, dar) => {
    const metinler = dilMetinleri(klasor, dil);
    for (const girdi of girdiler) {
      resolveStates(konu.uret(girdi).timeline).forEach((d, i) => {
        const yer = `girdi ${JSON.stringify(girdi)}, adım ${i + 1}`;
        const degerler = { ...d['deger'], ...d['hesap'] };
        const tutamaclar = tutamaclarOf(konu, girdi, d);
        const y = duzlemYerlesimi(tanim, d, metinler, degerler, dil, dar, tutamaclar);
        const eksenAdlari = [y.eksenAdlari.x, y.eksenAdlari.y].flatMap((a) => (a ? [{ ...a, id: `eksen ${a.metin}`, boy: EKSEN_ADI_BOYU }] : []));
        expect(solukSorunlari(eksenAdlari, tutamaclar, halkaOf(dar)), yer).toEqual([]);
        const cizimler: Cizim[] = [
          ...eksenAdlari.map(yaziCizimi),
          ...y.noktalar.filter((n) => n.opak >= GORUNUR).map((n) => ({ id: n.id, parca: daire(n.x, n.y, NOKTA_R + 0.75) })),
          ...y.oklar
            .filter((a) => a.opak >= GORUNUR && Math.hypot(a.x1 - a.x0, a.y1 - a.y0) > 2)
            .map((a) => ({ id: `${a.id} başı`, parca: okBasi(a.x0, a.y0, a.x1, a.y1) })),
        ];
        const capalar = new Map([...y.noktalar.map((n) => [n.id, n] as const), ...y.oklar.map((a) => [a.id, { x: a.x1, y: a.y1 }] as const)]);
        expect(etiketSorunlari(y.etiketler, cizimler, capalar, halkaOf(dar), tutamaclar), yer).toEqual([]);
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
