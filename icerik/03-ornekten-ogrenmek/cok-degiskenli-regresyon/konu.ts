import type { StatePatch, Step } from '@root101/cekirdek';
import { konuTanimla, type Girdi, type Uretim } from '@/lib/konu.ts';
import { EKSEN, enKucukKareler, METRE_UST, mse, noktaAletleri, normalDenklem, veriGirdileri, veriOf } from '@/lib/veri.ts';

// İkinci özellik: gün hafta sonu mu, 1 ya da 0. Model tahmin = w1 · sıcaklık + w2 · haftasonu + b. Grafikte bu,
// aralarında w2 kadar fark olan iki paralel doğrudur: biri hafta içi, biri hafta sonu.
export const HAFTASONU = [0, 0, 1, 0, 0, 1, 0, 1] as const;
const hId = (i: number) => `h${i}`;
const FARK_X = 33;

export function hesapla(g: Readonly<Record<string, number>>) {
  const { x, y } = veriOf(g);
  const h = HAFTASONU.map((v, i) => Math.round(g[hId(i)] ?? v));
  const [b, w1, w2] = normalDenklem(x.map((a, i) => [1, a, h[i] ?? 0]), y) as [number, number, number];
  const tek = enKucukKareler(x, y);
  const f = (a: number, hs: number) => w1 * a + w2 * hs + b;
  // Bütün günler aynı türdense ya da sıcaklıklar aynıysa iki özelliğin etkisi ayrılamaz.
  const tekil = new Set(h).size < 2 || tek.tekil;
  return {
    x,
    y,
    h,
    b,
    w1,
    w2,
    tek,
    tekil,
    mse1: mse(x, y, (a) => tek.w * a + tek.b),
    mse2: x.reduce((t, a, i) => t + ((y[i] ?? 0) - f(a, h[i] ?? 0)) ** 2, 0) / x.length,
  };
}

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const s = hesapla(girdi);
  const noktalar = (renkli: boolean): StatePatch =>
    Object.fromEntries(s.x.map((a, i) => [`nokta-${i}`, { x: a, y: s.y[i] ?? 0, renk: renkli && s.h[i] === 1 ? 'pirinc' : 'murekkep' }]));
  const deger = { w1: s.w1, w2: s.w2, b: s.b, mse: s.mse2 };
  const hesap = { mse1: s.mse1, tekW: s.tek.w, tekB: s.tek.b };
  const steps: Step[] = [
    { id: 'tek', duration: 800, patch: { ...noktalar(false), 'cizgi-tek': { w: s.tek.w, b: s.tek.b, renk: 'rota', etiket: 'tek' } } },
    { id: 'haftasonu', duration: 700, patch: noktalar(true) },
    { id: 'ozellik', duration: 500 },
    {
      id: 'iki-dogru',
      duration: 1000,
      patch: {
        'cizgi-tek': { opacity: 0.25, etiket: '' },
        'cizgi-ici': { w: s.w1, b: s.b, renk: 'murekkep', etiket: 'ici' },
        'cizgi-sonu': { w: s.w1, b: s.b + s.w2, renk: 'pirinc', etiket: 'sonu' },
      },
    },
    {
      id: 'fark',
      duration: 700,
      patch: { 'parca-fark': { x0: FARK_X, y0: s.w1 * FARK_X + s.b, x: FARK_X, y: s.w1 * FARK_X + s.b + s.w2, renk: 'rota', kesik: 0, kalin: 1, etiket: 'w2' } },
    },
    { id: 'kayip', duration: 800, patch: { metre: { deger: s.mse2, ust: METRE_UST, etiket: 'metre' } } },
    { id: 'genel', duration: 500 },
    { id: 'ozet', duration: 500 },
  ];
  return { timeline: { initial: { deger, hesap }, steps }, ...(s.tekil ? { uyari: 'tekil' } : {}) };
}

export default konuTanimla({
  unite: 'ornekten-ogrenmek',
  slug: 'cok-degiskenli-regresyon',
  sira: 8,
  sahne: { tur: 'veri', veri: EKSEN },
  onKosul: ['ornekten-ogrenmek/en-kucuk-kareler', 'matematik/matris-carpimi'],
  ilgili: ['ornekten-ogrenmek/asiri-ogrenme', 'sinir-agi/noron'],
  girdiler: [...HAFTASONU.map((v, i): Girdi => ({ id: hId(i), min: 0, max: 1, adim: 1, varsayilan: v })), ...veriGirdileri()],
  aletler: noktaAletleri,
  uret,
  defter: {
    hesapla: (g) => {
      const s = hesapla(g);
      return [s.w1, s.w2, s.b, s.mse1, s.mse2];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'NumPy',
      satirlar: [
        'import numpy as np',
        '',
        'x = np.array([{x0:t}, {x1:t}, {x2:t}, {x3:t},',
        '              {x4:t}, {x5:t}, {x6:t}, {x7:t}])',
        'h = np.array([{h0:t}, {h1:t}, {h2:t}, {h3:t}, {h4:t}, {h5:t}, {h6:t}, {h7:t}])',
        'y = np.array([{y0:t}, {y1:t}, {y2:t}, {y3:t},',
        '              {y4:t}, {y5:t}, {y6:t}, {y7:t}])',
        'X = np.c_[np.ones(8), x, h]',
        'A, c = X.T @ X, X.T @ y',
        'b, w1, w2 = np.linalg.solve(A, c)',
        'print(w1, w2, b)',
      ],
      isaret: { tek: [3, 4, 6, 7], haftasonu: [5], ozellik: [8], 'iki-dogru': [9, 10], fark: [10, 11], kayip: [11], genel: [8, 9, 10], ozet: [8, 9, 10] },
    },
    kutuphane: {
      kutuphane: 'scikit-learn',
      satirlar: [
        'from sklearn.linear_model import \\',
        '    LinearRegression',
        '',
        'X = np.c_[x, h]',
        'model = LinearRegression()',
        'model.fit(X, y)',
        'print(model.coef_, model.intercept_)',
        'print(model.predict([[27, 1]]))',
      ],
      isaret: { tek: [5], haftasonu: [4], ozellik: [4], 'iki-dogru': [5, 6], fark: [7], kayip: [6], genel: [4, 5, 6], ozet: [6, 7] },
    },
  },
});
