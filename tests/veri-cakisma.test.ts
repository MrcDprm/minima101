import { rectPolygon, resolveStates } from '@root101/cekirdek';
import { describe, expect, it } from 'vitest';
import { GORUNUR } from '@/components/sahneler/DuzlemSahnesi.tsx';
import { SABIT_YAZI, TABLO, veriYerlesimi } from '@/components/sahneler/VeriSahnesi.tsx';
import { YAZILMIS } from '@/lib/katalog';
import { uydur, varsayilanGirdi } from '@/lib/konu';
import { halkaOf } from '@/lib/tutamac';
import { daire, etiketSorunlari, sabitSorunlari, sabitYaziCizimi, tutamaclarOf, yaziCizimi, type Cizim, type Yazi } from './etiket-denetimi';
import { dilMetinleri } from './etiket-metinleri';

const veriKonulari = YAZILMIS.flatMap((y) => (y.konu.sahne.tur === 'veri' ? [{ ...y, tanim: y.konu.sahne.veri }] : []));
const DURUMLAR = (['tr', 'en'] as const).flatMap((dil) => [false, true].map((dar) => [dil, dar] as const));

describe.each(veriKonulari.map((y) => [y.yol, y] as const))('%s veri sahnesi', (_, { konu, klasor, tanim }) => {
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

  it.each(DURUMLAR)('etiketler hiçbir şeye binmez, sabit yazılar birbirine binmez, hepsi sahnede kalır; dil %s, telefon boyunda: %s', (dil, dar) => {
    const metinler = dilMetinleri(klasor, dil);
    const boyut = dar ? 'dar' : 'genis';
    for (const girdi of girdiler) {
      resolveStates(konu.uret(girdi).timeline).forEach((d, i) => {
        const yer = `girdi ${JSON.stringify(girdi)}, adım ${i + 1}`;
        const degerler = { ...d['deger'], ...d['hesap'] };
        // Tutamaçlar yalnızca etiketlerin yerini değiştirir. Önce tutamaçsız yerleşim kurulur; sabit yazılar
        // ondan denetlenir, etiketli karede yerleşim tutamaçlarla yeniden kurulur.
        const y = veriYerlesimi(tanim, d, metinler, degerler, dil, dar);
        const { centik: cb, eksen: eb } = SABIT_YAZI[boyut];
        // Sabit yazılar, gösterge ve tablo; birbirlerine dar kutuyla, etiketlere geniş kutuyla bakılır.
        const yazilar: Yazi[] = [
          ...[...y.xCentikleri, ...y.yCentikleri].map((c) => ({ ...c, id: `çentik ${c.metin}`, boy: cb })),
          ...[y.eksenAdlari.x, y.eksenAdlari.y].flatMap((a) => (a ? [{ ...a, id: `eksen ${a.metin}`, boy: eb }] : [])),
        ];
        const kutular: Cizim[] = [];
        const m = y.metre;
        if (m && m.opak >= GORUNUR) {
          kutular.push({ id: 'gösterge', parca: rectPolygon({ x: m.x, y: m.y, width: m.genislik, height: m.yukseklik }) });
          if (m.metin) yazilar.push({ id: `gösterge ${m.metin}`, metin: m.metin, x: m.x - 8, y: m.y + 11, hiza: 'end', boy: eb });
        }
        if (y.tablo && y.tablo.opak >= GORUNUR) {
          const yukseklik = TABLO.satir * (y.tablo.satirlar.length + 1) + 4;
          kutular.push({ id: 'tablo', parca: rectPolygon({ x: TABLO.x, y: TABLO.y - TABLO.satir, width: TABLO.sutun[0] + TABLO.sutun[1], height: yukseklik }) });
        }
        expect(sabitSorunlari([...yazilar.map(sabitYaziCizimi), ...kutular]), yer).toEqual([]);
        // Çizilenlere yalnızca etiketler bakılır; etiketsiz bir karede, örneğin kümeleme sahnelerinin çoğunda,
        // tutamaçları ve noktaların biçimini kurmaya gerek yoktur.
        if (y.etiketler.length === 0) return;
        const tutamaclar = tutamaclarOf(konu, girdi, d);
        const { etiketler } = veriYerlesimi(tanim, d, metinler, degerler, dil, dar, tutamaclar);
        const noktalar: Cizim[] = y.noktalar
          .filter((n) => n.opak >= GORUNUR)
          .map((n) => {
            const r = n.merkez ? 8.5 : 5.5;
            return { id: n.id, parca: n.kare ? rectPolygon({ x: n.x - r, y: n.y - r, width: 2 * r, height: 2 * r }) : daire(n.x, n.y, 6.75) };
          });
        const capalar = new Map(y.noktalar.map((n) => [n.id, n] as const));
        expect(etiketSorunlari(etiketler, [...yazilar.map(yaziCizimi), ...kutular, ...noktalar], capalar, halkaOf(dar), tutamaclar), yer).toEqual([]);
      });
    }
  });
});
