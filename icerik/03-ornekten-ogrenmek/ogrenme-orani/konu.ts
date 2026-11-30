import type { StatePatch, Step } from '@root101/cekirdek';
import { esitMi, konuTanimla, type Alet, type Uretim, type VeriTanimi } from '@/lib/konu.ts';
import { egim, inis } from '../gradyan-inisi/konu.ts';

// Gradyan inişindeki kayıp, L(w) = (w − 3)² + 0,5. Grafikte yatay eksen adım, dikey eksen ağırlık w; dip w = 3.
export const ADIM = 20;
export const EKSEN: VeriTanimi = { xMin: 0, xMax: ADIM, yMin: -2, yMax: 8, xAdim: 5, yAdim: 2 };
export const KARSILASTIR = { kucuk: 0.05, zikzak: 0.9, buyuk: 1.05 } as const;
const DIP = 3;

// Bir öğrenme oranının adım adım ağırlıkları. Grafikten çıkan ağırlık çizilmez; eğri orada kesilir.
function egri(ad: string, ws: readonly number[], renk: string, opacity = 1): StatePatch {
  const icinde = (w: number) => w >= EKSEN.yMin && w <= EKSEN.yMax;
  const patch: Record<string, Record<string, number | string>> = {};
  for (let k = 0; k < ws.length - 1; k++) {
    const [a, b] = [ws[k] ?? 0, ws[k + 1] ?? 0];
    if (!icinde(a) || !icinde(b)) break;
    patch[`parca-${ad}${k}`] = { x0: k, y0: a, x: k + 1, y: b, renk, kesik: 0, kalin: 1, opacity };
  }
  return patch;
}

// Eğrinin grafikte kalan son noktası: etiket oraya yazılır.
function sonNokta(ws: readonly number[]): { x: number; y: number } {
  let k = 0;
  while (k + 1 < ws.length && (ws[k + 1] ?? 0) >= EKSEN.yMin && (ws[k + 1] ?? 0) <= EKSEN.yMax) k++;
  return { x: k, y: ws[k] ?? 0 };
}

export function hesapla(g: Readonly<Record<string, number>>) {
  const [lr, w0] = [g['lr'] ?? 0.3, g['w0'] ?? -1];
  const ws = inis(w0, lr, ADIM);
  const son = ws[ADIM] ?? w0;
  return { lr, w0, ws, son, uzaklik: Math.abs(son - DIP) };
}

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const h = hesapla(girdi);
  const kucuk = inis(h.w0, KARSILASTIR.kucuk, ADIM);
  const zikzak = inis(h.w0, KARSILASTIR.zikzak, ADIM);
  const buyuk = inis(h.w0, KARSILASTIR.buyuk, ADIM);
  const etiket = (ad: string, ws: readonly number[]) => ({ [`yazi-${ad}`]: { ...sonNokta(ws), etiket: ad, hiza: 'end' } });
  const soldur = (opacity: number): StatePatch => ({ ...egri('k', kucuk, 'gol', opacity), ...egri('z', zikzak, 'murekkep', opacity), ...egri('b', buyuk, 'pirinc', opacity) });
  const deger = { lr: h.lr, w: h.son, adim: ADIM };
  const hesap = { uzaklik: h.uzaklik, w0: h.w0, w1: h.ws[1] ?? h.w0, g0: egim(h.w0), carpan: 1 - 2 * h.lr };
  const steps: Step[] = [
    {
      id: 'eksen',
      duration: 600,
      patch: { 'parca-dip': { x0: 0, y0: DIP, x: ADIM, y: DIP, renk: 'soluk' }, 'yazi-dip': { x: ADIM, y: DIP + 0.5, etiket: 'dip', hiza: 'end' }, 'nokta-bas': { x: 0, y: h.w0, renk: 'pirinc' } },
    },
    { id: 'kucuk', duration: 1000, patch: { ...egri('k', kucuk, 'gol'), ...etiket('kucuk', kucuk) } },
    { id: 'zikzak', duration: 1000, patch: { ...egri('z', zikzak, 'murekkep'), ...etiket('zikzak', zikzak) } },
    { id: 'buyuk', duration: 1000, patch: { ...egri('b', buyuk, 'pirinc'), ...etiket('buyuk', buyuk) } },
    {
      id: 'senin',
      duration: 1000,
      patch: {
        ...soldur(0.3),
        'yazi-kucuk': null,
        'yazi-zikzak': null,
        'yazi-buyuk': null,
        ...egri('s', h.ws, 'rota'),
        ...etiket('senin', h.ws),
      },
    },
    { id: 'sinir', duration: 500 },
    { id: 'ozet', duration: 500 },
  ];
  const uyari = h.lr > 1 ? 'buyuk' : h.lr > 0.5 ? 'zikzak' : h.uzaklik > 0.1 ? 'kucuk' : undefined;
  return { timeline: { initial: { deger, hesap }, steps }, ...(uyari ? { uyari } : {}) };
}

// Başlangıç noktası dikeyde çekilir. Senin eğrinin ilk adımının indiği nokta da çekilir: ilk adımın boyu
// öğrenme oranıyla orantılı olduğu için bu nokta öğrenme oranını değiştirir.
const aletler: readonly Alet[] = [
  { id: 'w0', girdiler: ['w0'], yon: 'y', yer: (g, f) => (f['nokta-bas'] ? { x: 0, y: g['w0'] ?? -1 } : null), tasi: (n) => ({ w0: n.y }) },
  {
    id: 'lr',
    girdiler: ['lr'],
    yon: 'y',
    yer: (g, f) => {
      const h = hesapla(g);
      const w1 = h.ws[1] ?? h.w0;
      const e = f['parca-s0'];
      if (Math.abs(egim(h.w0)) < 0.5 || typeof e?.['y'] !== 'number' || !esitMi(e['y'], w1)) return null;
      return { x: 1, y: w1 };
    },
    tasi: (n, g): Record<string, number> => {
      const w0 = g['w0'] ?? -1;
      const e = egim(w0);
      return Math.abs(e) < 0.5 ? {} : { lr: (w0 - n.y) / e };
    },
  },
];

export default konuTanimla({
  unite: 'ornekten-ogrenmek',
  slug: 'ogrenme-orani',
  sira: 7,
  sahne: { tur: 'veri', veri: EKSEN },
  onKosul: ['ornekten-ogrenmek/gradyan-inisi'],
  ilgili: ['derin-egitim/ogrenme-orani-plani', 'derin-egitim/adam', 'derin-egitim/momentum'],
  girdiler: [
    { id: 'lr', min: 0.01, max: 1.1, adim: 0.01, varsayilan: 0.3 },
    { id: 'w0', min: -2, max: 8, adim: 0.1, varsayilan: -1 },
  ],
  aletler,
  uret,
  defter: { hesapla: (g) => hesapla(g).ws },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'def egim(w):',
        '    return 2 * (w - 3)',
        '',
        'def indir(w, lr, n=20):',
        '    for _ in range(n):',
        '        w = w - lr * egim(w)',
        '    return w',
        '',
        'w0 = {w0}',
        'for lr in [0.05, 0.9, 1.05]:',
        '    print(lr, indir(w0, lr))',
        'print({lr}, indir(w0, {lr}))',
      ],
      isaret: { eksen: [9], kucuk: [10, 11], zikzak: [10, 11], buyuk: [10, 11], senin: [12], sinir: [6], ozet: [4, 5, 6, 7] },
    },
    kutuphane: {
      kutuphane: 'PyTorch',
      satirlar: [
        'import torch',
        '',
        'w = torch.tensor({w0},',
        '                 requires_grad=True)',
        'opt = torch.optim.SGD([w], lr={lr})',
        'for adim in range(20):',
        '    kayip = (w - 3) ** 2 + 0.5',
        '    opt.zero_grad()',
        '    kayip.backward()',
        '    opt.step()',
        'print(w.item())',
      ],
      isaret: { eksen: [3, 4], kucuk: [5], zikzak: [5], buyuk: [5], senin: [5, 6, 7, 8, 9, 10, 11], sinir: [5], ozet: [6, 10] },
    },
  },
});
