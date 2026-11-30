import type { Step } from '@root101/cekirdek';
import { konuTanimla, type Alet, type Uretim } from '@/lib/konu.ts';

// Alan diyagramı: 10 × 5'lik kare bütün nüfus, her bölgenin alanı olasılığıdır.
const G = 10;
const Y = 5;

export function bayes(p: number, duy: number, yp: number) {
  const dogru = p * duy;
  const yanlis = (1 - p) * yp;
  return { dogru, yanlis, sonsal: dogru / (dogru + yanlis) };
}

const dikdortgen = (x0: number, x1: number, y1: number, renk: string, opacity = 1) => ({
  n: 4,
  renk,
  x0,
  y0: 0,
  x1,
  y1: 0,
  x2: x1,
  y2: y1,
  x3: x0,
  y3: y1,
  opacity,
});

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const p = girdi['p'] ?? 0.1;
  const duy = girdi['duy'] ?? 0.9;
  const yp = girdi['yp'] ?? 0.1;
  const b = bayes(p, duy, yp);
  const sinir = G * p;
  const steps: Step[] = [
    {
      id: 'kare',
      duration: 600,
      patch: { 'cokgen-saglikli': dikdortgen(0, G, Y, 'toprak'), 'yazi-tum': { x: G / 2, y: Y + 0.45, etiket: 'tum' } },
    },
    {
      id: 'hasta',
      duration: 1100,
      patch: {
        'yazi-tum': null,
        'cokgen-saglikli': dikdortgen(sinir, G, Y, 'toprak'),
        'cokgen-hasta': dikdortgen(0, sinir, Y, 'pirinc'),
        'yazi-hasta': { x: sinir / 2, y: Y + 0.45, etiket: 'hasta' },
        'yazi-saglikli': { x: (sinir + G) / 2, y: Y + 0.45, etiket: 'saglikli' },
      },
    },
    { id: 'dp', patch: { 'cokgen-dp': dikdortgen(0, sinir, Y * duy, 'rota'), 'yazi-dp': { x: sinir / 2, y: -0.5, etiket: 'dp' } } },
    { id: 'yp', patch: { 'cokgen-yp': dikdortgen(sinir, G, Y * yp, 'gol'), 'yazi-yp': { x: (sinir + G) / 2, y: -0.5, etiket: 'yp' } } },
    { id: 'pozitif', duration: 1000, patch: { 'cokgen-hasta': { opacity: 0.2 }, 'cokgen-saglikli': { opacity: 0.2 } } },
    { id: 'bayes', duration: 600 },
    { id: 'ozet', duration: 500 },
  ];
  const deger = { p, duy, yp, sonsal: b.sonsal };
  const hesap = { dogru: b.dogru, yanlis: b.yanlis };
  const uyari = b.sonsal < 0.5 ? 'dusuk' : undefined;
  return { timeline: { initial: { deger, hesap }, steps }, ...(uyari ? { uyari } : {}) };
}

// Alan diyagramının sınırları tutulur: hasta bölgesinin sağ kenarı yaygınlığı, iki pozitif dikdörtgenin üst
// kenarları duyarlılığı ve yanlış pozitif oranını değiştirir.
const olasilikAletleri: readonly Alet[] = [
  { id: 'p', girdiler: ['p'], yon: 'x', yer: (g, f) => (f['cokgen-hasta'] ? { x: G * (g['p'] ?? 0), y: Y } : null), tasi: (n) => ({ p: n.x / G }) },
  {
    id: 'duy',
    girdiler: ['duy'],
    yon: 'y',
    yer: (g, f) => (f['cokgen-dp'] ? { x: (G * (g['p'] ?? 0)) / 2, y: Y * (g['duy'] ?? 0) } : null),
    tasi: (n) => ({ duy: n.y / Y }),
  },
  {
    id: 'yp',
    girdiler: ['yp'],
    yon: 'y',
    yer: (g, f) => (f['cokgen-yp'] ? { x: (G * (g['p'] ?? 0) + G) / 2, y: Y * (g['yp'] ?? 0) } : null),
    tasi: (n) => ({ yp: n.y / Y }),
  },
];

export default konuTanimla({
  unite: 'matematik',
  slug: 'olasilik',
  sira: 10,
  sahne: { tur: 'duzlem', duzlem: { xMin: -0.6, xMax: 10.6, yMin: -0.9, eksenler: false } },
  onKosul: [],
  ilgili: ['matematik/dagilimlar', 'siniflandirma/naive-bayes', 'siniflandirma/karisiklik-matrisi'],
  girdiler: [
    { id: 'p', min: 0.05, max: 0.5, adim: 0.05, varsayilan: 0.1 },
    { id: 'duy', min: 0.5, max: 0.95, adim: 0.05, varsayilan: 0.9 },
    { id: 'yp', min: 0.05, max: 0.3, adim: 0.05, varsayilan: 0.1 },
  ],
  aletler: olasilikAletleri,
  uret,
  defter: {
    hesapla: (g) => {
      const r = bayes(g['p'] ?? 0.1, g['duy'] ?? 0.9, g['yp'] ?? 0.1);
      return [r.dogru, r.yanlis, r.sonsal];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'p = {p}',
        'duy = {duy}',
        'yp = {yp}',
        'dogru = p * duy',
        'yanlis = (1 - p) * yp',
        'sonsal = dogru / (dogru + yanlis)',
        'print(sonsal)',
      ],
      isaret: { kare: [1], hasta: [1], dp: [2, 4], yp: [3, 5], pozitif: [4, 5], bayes: [6], ozet: [7] },
    },
    kutuphane: {
      kutuphane: 'NumPy',
      satirlar: [
        'import numpy as np',
        '',
        'rng = np.random.default_rng(0)',
        'n = 1_000_000',
        'hasta = rng.random(n) < {p}',
        'test = np.where(hasta,',
        '    rng.random(n) < {duy},',
        '    rng.random(n) < {yp})',
        'print(hasta[test].mean())',
      ],
      isaret: { kare: [4], hasta: [5], dp: [6, 7], yp: [8], pozitif: [6, 7, 8], bayes: [9], ozet: [9] },
    },
  },
});
