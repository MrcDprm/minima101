import type { StatePatch, Step } from '@root101/cekirdek';
import { konuTanimla, type Alet, type Uretim, type VeriTanimi } from '@/lib/konu.ts';
import { EKSEN, N, noktaAletleri, tabloAletleri, veriGirdileri, veriOf } from '@/lib/veri.ts';

// Tablolu veri tahtası: solda günlerin tablosu, sağda aynı günler nokta olarak.
export const TABLOLU: VeriTanimi = { ...EKSEN, xAdim: 10, tablo: true };

export function hesapla(g: Readonly<Record<string, number>>) {
  const { x, y } = veriOf(g);
  const satir = Math.min(N, Math.max(1, Math.round(g['satir'] ?? 6)));
  const yeni = g['yeni'] ?? 27;
  return { x, y, satir, yeni, sx: x[satir - 1] ?? 0, sy: y[satir - 1] ?? 0 };
}

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const h = hesapla(girdi);
  const satirlar = (vurgu: number): StatePatch =>
    Object.fromEntries(h.x.map((a, i) => [`satir-${i}`, { i, x: a, y: h.y[i] ?? 0, vurgu: i === vurgu ? 1 : 0 }]));
  const deger = { satir: h.satir, sx: h.sx, sy: h.sy, n: N };
  const hesap = { yeni: h.yeni };
  const steps: Step[] = [
    { id: 'tablo', duration: 700, patch: { tablo: { sutun: '' }, ...satirlar(-1) } },
    { id: 'ozellik', duration: 500, patch: { tablo: { sutun: 'x' } } },
    { id: 'etiket', duration: 500, patch: { tablo: { sutun: 'y' } } },
    { id: 'satir', duration: 800, patch: { tablo: { sutun: '' }, ...satirlar(h.satir - 1), [`nokta-${h.satir - 1}`]: { x: h.sx, y: h.sy, renk: 'rota' } } },
    {
      id: 'noktalar',
      duration: 900,
      patch: { ...satirlar(-1), ...Object.fromEntries(h.x.map((a, i) => [`nokta-${i}`, { x: a, y: h.y[i] ?? 0, renk: 'murekkep' }])) },
    },
    {
      id: 'yeni',
      duration: 800,
      patch: {
        'satir-8': { i: 8, x: h.yeni, y: 0, bos: 1, vurgu: 1 },
        'parca-yeni': { x0: h.yeni, y0: 0, x: h.yeni, y: EKSEN.yMax, renk: 'rota' },
        'yazi-soru': { x: h.yeni, y: EKSEN.yMax - 4, etiket: 'soru', hiza: 'start' },
      },
    },
    { id: 'gozetimli', duration: 500 },
    { id: 'ozet', duration: 500 },
  ];
  return { timeline: { initial: { deger, hesap }, steps } };
}

// Yarının sıcaklığı, soru işaretli kesik çizgi tutulup yatayda kaydırılır.
const yeniAleti: Alet = {
  id: 'yeni',
  girdiler: ['yeni'],
  yon: 'x',
  yer: (g, f) => (f['parca-yeni'] ? { x: g['yeni'] ?? 27, y: EKSEN.yMax / 2 } : null),
  tasi: (n) => ({ yeni: n.x }),
};

export default konuTanimla({
  unite: 'ornekten-ogrenmek',
  slug: 'veri',
  sira: 2,
  sahne: { tur: 'veri', veri: TABLOLU },
  onKosul: ['ornekten-ogrenmek/kural-ve-ogrenme', 'matematik/vektor'],
  ilgili: ['ornekten-ogrenmek/dogrusal-regresyon', 'ornekten-ogrenmek/egitim-test'],
  girdiler: [{ id: 'satir', min: 1, max: N, adim: 1, varsayilan: 6 }, { id: 'yeni', min: 8, max: 34, adim: 1, varsayilan: 27 }, ...veriGirdileri()],
  aletler: [...tabloAletleri(TABLOLU), ...noktaAletleri, yeniAleti],
  uret,
  defter: {
    hesapla: (g) => {
      const h = hesapla(g);
      return [N, h.sx, h.sy, h.x.reduce((t, v) => t + v, 0) / N, h.y.reduce((t, v) => t + v, 0) / N];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'gunler = [',
        '    ({x0:t}, {y0:t}), ({x1:t}, {y1:t}),',
        '    ({x2:t}, {y2:t}), ({x3:t}, {y3:t}),',
        '    ({x4:t}, {y4:t}), ({x5:t}, {y5:t}),',
        '    ({x6:t}, {y6:t}), ({x7:t}, {y7:t}),',
        ']',
        'x = [g[0] for g in gunler]',
        'y = [g[1] for g in gunler]',
        'i = {satir:t} - 1',
        'print(len(gunler), x[i], y[i])',
        'yarin = {yeni:t}',
      ],
      isaret: {
        tablo: [1, 2, 3, 4, 5, 6],
        ozellik: [7],
        etiket: [8],
        satir: [9, 10],
        noktalar: [7, 8],
        yeni: [11],
        gozetimli: [7, 8, 11],
        ozet: [1, 7, 8],
      },
    },
    kutuphane: {
      kutuphane: 'pandas',
      satirlar: [
        'import pandas as pd',
        '',
        'df = pd.DataFrame({',
        "    'sicaklik': [{x0:t}, {x1:t}, {x2:t}, {x3:t},",
        '                 {x4:t}, {x5:t}, {x6:t}, {x7:t}],',
        "    'satis': [{y0:t}, {y1:t}, {y2:t}, {y3:t},",
        '              {y4:t}, {y5:t}, {y6:t}, {y7:t}],',
        '})',
        "X = df[['sicaklik']]",
        "y = df['satis']",
        'print(X.shape, y.shape)',
        'print(df.iloc[{satir:t} - 1])',
      ],
      isaret: {
        tablo: [3, 4, 5, 6, 7, 8],
        ozellik: [9],
        etiket: [10],
        satir: [12],
        noktalar: [11],
        yeni: [9],
        gozetimli: [9, 10, 11],
        ozet: [3, 9, 10],
      },
    },
  },
});
