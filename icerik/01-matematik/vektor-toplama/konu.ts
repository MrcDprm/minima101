import type { Step } from '@root101/cekirdek';
import { konuTanimla, okAleti, esitMi, type Alet, type Uretim } from '@/lib/konu.ts';

export const A = [3, 1] as const;

export function hesapla(bx: number, by: number, k: number) {
  return { tx: A[0] + bx, ty: A[1] + by, kax: k * A[0], kay: k * A[1] };
}

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const bx = girdi['bx'] ?? 1;
  const by = girdi['by'] ?? 2.5;
  const k = girdi['k'] ?? 1.5;
  const h = hesapla(bx, by, k);
  const [ax, ay] = A;
  const deger = { ax, ay, bx, by, k, ...h };
  const steps: Step[] = [
    { id: 'a', duration: 700, patch: { 'ok-a': { x0: 0, y0: 0, x: ax, y: ay, renk: 'murekkep', etiket: 'a' } } },
    { id: 'b', patch: { 'ok-b': { x0: 0, y0: 0, x: bx, y: by, renk: 'gol', etiket: 'b' } } },
    { id: 'kaydir', duration: 1200, patch: { 'ok-b': { x0: ax, y0: ay, x: h.tx, y: h.ty } } },
    { id: 'toplam', patch: { 'ok-b': { etiket: '' }, 'ok-t': { x0: 0, y0: 0, x: h.tx, y: h.ty, renk: 'rota', etiket: 't' } } },
    { id: 'olcek', duration: 1200, patch: { 'ok-b': null, 'ok-t': null, 'ok-a': { x: h.kax, y: h.kay, renk: 'pirinc', etiket: 'ka' } } },
    { id: 'ozet', duration: 500 },
  ];
  return {
    timeline: { initial: { deger }, steps },
    ...(k < 0 ? { uyari: 'negatif' } : k === 0 ? { uyari: 'sifir' } : {}),
  };
}

// k, ölçeklenmiş a'nın ucundan tutulur: bırakılan noktanın a doğrultusundaki izdüşümü yeni k olur.
const kAleti: Alet = {
  id: 'k',
  girdiler: ['k'],
  yon: 'xy',
  yer: (g, frame) => {
    const e = frame['ok-a'];
    const k = g['k'] ?? 0;
    if (!e || e['etiket'] !== 'ka' || typeof e['x'] !== 'number' || typeof e['y'] !== 'number') return null;
    return esitMi(e['x'], k * A[0]) && esitMi(e['y'], k * A[1]) ? { x: e['x'], y: e['y'] } : null;
  },
  tasi: (p) => ({ k: (p.x * A[0] + p.y * A[1]) / (A[0] ** 2 + A[1] ** 2) }),
};

export default konuTanimla({
  unite: 'matematik',
  slug: 'vektor-toplama',
  sira: 2,
  sahne: { tur: 'duzlem', duzlem: { xMin: -4, xMax: 8, yMin: -2.2 } },
  onKosul: ['matematik/vektor'],
  ilgili: ['matematik/nokta-carpim', 'matematik/matris-donusumu'],
  girdiler: [
    { id: 'bx', min: -3, max: 4, adim: 0.5, varsayilan: 1 },
    { id: 'by', min: -2, max: 3, adim: 0.5, varsayilan: 2.5 },
    { id: 'k', min: -1, max: 2.5, adim: 0.5, varsayilan: 1.5 },
  ],
  // b'nin ucu, ok kaydırılınca da tutulur; k, ölçeklenen a'nın ucu a doğrultusunda çekilerek değişir.
  aletler: [okAleti('b', ['ok-b'], 'bx', 'by'), kAleti],
  uret,
  defter: {
    hesapla: (g) => {
      const h = hesapla(g['bx'] ?? 1, g['by'] ?? 2.5, g['k'] ?? 1.5);
      return [h.tx, h.ty, h.kax, h.kay];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'a = [3.0, 1.0]',
        'b = [{bx}, {by}]',
        'k = {k}',
        'toplam = [a[0] + b[0], a[1] + b[1]]',
        'olcekli = [k * a[0], k * a[1]]',
        'print(toplam, olcekli)',
      ],
      isaret: { a: [1], b: [2], kaydir: [4], toplam: [4], olcek: [3, 5], ozet: [6] },
    },
    kutuphane: {
      kutuphane: 'NumPy',
      satirlar: ['import numpy as np', '', 'a = np.array([3.0, 1.0])', 'b = np.array([{bx}, {by}])', 'print(a + b)', 'print({k} * a)'],
      isaret: { a: [3], b: [4], kaydir: [5], toplam: [5], olcek: [6], ozet: [5, 6] },
    },
  },
});
