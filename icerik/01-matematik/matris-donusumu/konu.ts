import type { StatePatch, Step } from '@root101/cekirdek';
import { konuTanimla, okAleti, type Uretim } from '@/lib/konu.ts';

// Küçük bir ev çizimi: dönüşümün neyi büktüğü bir şeklin üzerinde görünsün diye.
export const EV: readonly (readonly [number, number])[] = [
  [0, 0],
  [1, 0],
  [1, 0.7],
  [0.5, 1.1],
  [0, 0.7],
];

export function donustur(a: number, b: number, c: number, d: number) {
  return { ev: EV.map(([x, y]) => [a * x + b * y, c * x + d * y] as const), det: a * d - b * c };
}

const cokgen = (noktalar: readonly (readonly [number, number])[], renk: string): Record<string, number | string> => {
  const e: Record<string, number | string> = { n: noktalar.length, renk };
  noktalar.forEach(([x, y], i) => {
    e[`x${i}`] = x;
    e[`y${i}`] = y;
  });
  return e;
};

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const a = girdi['a'] ?? 1;
  const b = girdi['b'] ?? 0.6;
  const c = girdi['c'] ?? 0;
  const d = girdi['d'] ?? 1;
  const { ev, det } = donustur(a, b, c, d);
  const kare: [number, number][] = [
    [0, 0],
    [a, c],
    [a + b, c + d],
    [b, d],
  ];
  const deger = { a, b, c, d, det };
  const baslangic: StatePatch = {
    'cokgen-ev': cokgen(EV, 'toprak'),
    'ok-i': { x0: 0, y0: 0, x: 1, y: 0, renk: 'rota', etiket: 'i' },
    'ok-j': { x0: 0, y0: 0, x: 0, y: 1, renk: 'gol', etiket: 'j' },
  };
  const steps: Step[] = [
    { id: 'sekil', duration: 700, patch: baslangic },
    { id: 'i', duration: 1000, patch: { 'ok-i': { x: a, y: c } } },
    { id: 'j', duration: 1000, patch: { 'ok-j': { x: b, y: d } } },
    { id: 'donusum', duration: 1400, patch: { 'cokgen-ev': cokgen(ev, 'toprak') } },
    { id: 'kare', patch: { 'cokgen-kare': cokgen(kare, 'pirinc') } },
    { id: 'ozet', duration: 500 },
  ];
  const uyari = Math.abs(det) < 0.05 ? 'sifir' : det < 0 ? 'ters' : undefined;
  return { timeline: { initial: { deger }, steps }, ...(uyari ? { uyari } : {}) };
}

export default konuTanimla({
  unite: 'matematik',
  slug: 'matris-donusumu',
  sira: 5,
  sahne: { tur: 'duzlem', duzlem: { xMin: -4, xMax: 4, yMin: -2.3 } },
  onKosul: ['matematik/vektor-toplama', 'matematik/matris-carpimi'],
  ilgili: ['matematik/ozdeger', 'sinir-agi/ileri-yayilim', 'goruntu-isleme/geometrik-donusum'],
  girdiler: [
    { id: 'a', min: -1, max: 1.1, adim: 0.1, varsayilan: 1 },
    { id: 'b', min: -1, max: 1.1, adim: 0.1, varsayilan: 0.6 },
    { id: 'c', min: -1, max: 1.1, adim: 0.1, varsayilan: 0 },
    { id: 'd', min: -1, max: 1.1, adim: 0.1, varsayilan: 1 },
  ],
  // Birim vektörlerin dönüşmüş uçları matrisin sütunlarıdır: î'nün ucu (a, c), ĵ'nin ucu (b, d).
  aletler: [okAleti('i', ['ok-i'], 'a', 'c'), okAleti('j', ['ok-j'], 'b', 'd')],
  uret,
  defter: {
    hesapla: (g) => {
      const r = donustur(g['a'] ?? 1, g['b'] ?? 0.6, g['c'] ?? 0, g['d'] ?? 1);
      return [...r.ev.flat(), r.det];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'M = [[{a}, {b}],',
        '     [{c}, {d}]]',
        'ev = [(0, 0), (1, 0), (1, 0.7),',
        '      (0.5, 1.1), (0, 0.7)]',
        'yeni = [(M[0][0] * x + M[0][1] * y,',
        '         M[1][0] * x + M[1][1] * y)',
        '        for x, y in ev]',
        'det = (M[0][0] * M[1][1]',
        '       - M[0][1] * M[1][0])',
      ],
      isaret: { sekil: [3, 4], i: [1, 2], j: [1, 2], donusum: [5, 6, 7], kare: [8, 9], ozet: [8, 9] },
    },
    kutuphane: {
      kutuphane: 'NumPy',
      satirlar: [
        'import numpy as np',
        '',
        'M = np.array([[{a}, {b}],',
        '              [{c}, {d}]])',
        'ev = np.array([[0, 0], [1, 0],',
        '               [1, 0.7], [0.5, 1.1],',
        '               [0, 0.7]])',
        'yeni = ev @ M.T',
        'det = np.linalg.det(M)',
      ],
      isaret: { sekil: [5, 6, 7], i: [3, 4], j: [3, 4], donusum: [8], kare: [9], ozet: [9] },
    },
  },
});
