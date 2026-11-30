import type { StatePatch, Step } from '@root101/cekirdek';
import { konuTanimla, okAleti, type Uretim } from '@/lib/konu.ts';

// İki ağırlıklı bir kayıp: yukarıdan bakınca eş yükselti çizgileri iç içe elipsler.
export const f = (w1: number, w2: number): number => (w1 * w1) / 4 + w2 * w2;
export const gradyan = (w1: number, w2: number): [number, number] => [w1 / 2, 2 * w2];
// Oklar okunur boyda kalsın diye gradyanın bu katı uzunlukta çizilir.
export const OLCEK = 0.25;
export const LR = 0.3;
const SEVIYELER = [6, 4.2, 2.8, 1.6, 0.7];

export function adim(w1: number, w2: number) {
  const [g1, g2] = gradyan(w1, w2);
  const y1 = w1 - LR * g1;
  const y2 = w2 - LR * g2;
  return { g1, g2, y1, y2, yf: f(y1, y2) };
}

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const w1 = girdi['w1'] ?? 3;
  const w2 = girdi['w2'] ?? 1.5;
  const a = adim(w1, w2);
  const harita: StatePatch = Object.fromEntries(
    SEVIYELER.map((c, i) => [`elips-${i}`, { x: 0, y: 0, rx: 2 * Math.sqrt(c), ry: Math.sqrt(c), ton: i }]),
  );
  const [d1x, d2y] = [OLCEK * a.g1, OLCEK * a.g2];
  // Çok kısa bir okun etiketi P'nin etiketine biner; o zaman yazılmaz, değeri adım metninde okunur.
  const kisa = (uzunluk: number) => Math.abs(uzunluk) < 0.6;
  const steps: Step[] = [
    { id: 'harita', duration: 600, patch: harita },
    { id: 'nokta', patch: { 'nokta-p': { x: w1, y: w2, renk: 'pirinc', etiket: 'p' } } },
    { id: 'w1', patch: { 'ok-d1': { x0: w1, y0: w2, x: w1 + d1x, y: w2, renk: 'murekkep', etiket: kisa(d1x) ? '' : 'd1' } } },
    { id: 'w2', patch: { 'ok-d2': { x0: w1, y0: w2, x: w1, y: w2 + d2y, renk: 'gol', etiket: kisa(d2y) ? '' : 'd2' } } },
    // Gradyan oku iki kısmi türev okunun uçlarının köşesine çıkar; kısmi türevlerin etiketleri ona yer açar.
    {
      id: 'gradyan',
      duration: 1000,
      patch: {
        'ok-d1': { etiket: '' },
        'ok-d2': { etiket: '' },
        'ok-g': { x0: w1, y0: w2, x: w1 + d1x, y: w2 + d2y, renk: 'rota', etiket: kisa(Math.hypot(d1x, d2y)) ? '' : 'g' },
      },
    },
    { id: 'dik', duration: 500 },
    {
      id: 'inis',
      duration: 1200,
      patch: {
        'ok-d1': null,
        'ok-d2': null,
        'ok-g': null,
        'nokta-p': { etiket: '' },
        'ok-adim': { x0: w1, y0: w2, x: a.y1, y: a.y2, renk: 'murekkep' },
        'nokta-yeni': { x: a.y1, y: a.y2, renk: 'rota', etiket: 'yeni', yer: 'alt' },
      },
    },
  ];
  const deger = { w1, w2, f: f(w1, w2), g1: a.g1, g2: a.g2 };
  const hesap = { yw1: a.y1, yw2: a.y2, yf: a.yf, lr: LR };
  const uyari = Math.abs(a.g1) < 1e-9 && Math.abs(a.g2) < 1e-9 ? 'dip' : undefined;
  return { timeline: { initial: { deger, hesap }, steps }, ...(uyari ? { uyari } : {}) };
}

export default konuTanimla({
  unite: 'matematik',
  slug: 'gradyan',
  sira: 9,
  sahne: { tur: 'duzlem', duzlem: { xMin: -5, xMax: 5, yMin: -3.08 } },
  onKosul: ['matematik/turev', 'matematik/vektor'],
  ilgili: ['ornekten-ogrenmek/gradyan-inisi', 'ornekten-ogrenmek/cok-degiskenli-regresyon', 'matematik/zincir-kurali'],
  girdiler: [
    { id: 'w1', min: -4, max: 4, adim: 0.5, varsayilan: 3 },
    { id: 'w2', min: -2, max: 2, adim: 0.5, varsayilan: 1.5 },
  ],
  // Gradyanın hesaplandığı nokta haritada gezdirilir.
  aletler: [okAleti('p', ['nokta-p'], 'w1', 'w2')],
  uret,
  defter: {
    hesapla: (g) => {
      const a = adim(g['w1'] ?? 3, g['w2'] ?? 1.5);
      return [a.g1, a.g2, a.y1, a.y2, a.yf];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'def f(w1, w2):',
        '    return w1 ** 2 / 4 + w2 ** 2',
        '',
        'w1, w2 = {w1}, {w2}',
        'g1 = w1 / 2',
        'g2 = 2 * w2',
        'lr = 0.3',
        'w1, w2 = w1 - lr * g1, w2 - lr * g2',
        'print(g1, g2, f(w1, w2))',
      ],
      isaret: { harita: [1, 2], nokta: [4], w1: [5], w2: [6], gradyan: [5, 6], dik: [5, 6], inis: [7, 8, 9] },
    },
    kutuphane: {
      kutuphane: 'PyTorch',
      satirlar: [
        'import torch',
        '',
        'w = torch.tensor([{w1}, {w2}],',
        '                 requires_grad=True)',
        'f = w[0] ** 2 / 4 + w[1] ** 2',
        'f.backward()',
        'print(w.grad)',
      ],
      isaret: { harita: [5], nokta: [3, 4], w1: [6, 7], w2: [6, 7], gradyan: [7], dik: [7], inis: [7] },
    },
  },
});
