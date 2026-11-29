import type { StatePatch, Step } from '@root101/cekirdek';
import { konuTanimla, type Uretim } from '@/lib/konu.ts';

// k zarın toplamının kesin dağılımı: her yeni zar, eski dağılımı altı yüzle evriştirir.
// Dizinin i. elemanı, toplamın k + i olma olasılığıdır.
export function zarDagilimi(k: number): number[] {
  let dagilim = [1];
  for (let z = 0; z < k; z++) {
    const yeni = new Array<number>(dagilim.length + 5).fill(0);
    dagilim.forEach((p, i) => {
      for (let yuz = 0; yuz < 6; yuz++) yeni[i + yuz] = (yeni[i + yuz] ?? 0) + p / 6;
    });
    dagilim = yeni;
  }
  return dagilim;
}

// İkili entropi: bir paranın sonucunun ne kadar belirsiz olduğu, bit cinsinden.
export const entropi = (p: number): number => (p <= 0 || p >= 1 ? 0 : -(p * Math.log2(p) + (1 - p) * Math.log2(1 - p)));

const cubuklar = (k: number): StatePatch => {
  const d = zarDagilimi(k);
  return Object.fromEntries(d.map((p, i) => [`cubuk-${i}`, { x: k + i, h: p }]));
};

// Bir önceki adımda olup bu adımda olmayan çubuklar kaldırılır.
const kaldir = (onceki: number, simdi: number): StatePatch =>
  Object.fromEntries(Array.from({ length: Math.max(0, onceki - simdi) }, (_, i) => [`cubuk-${simdi + i}`, null]));

const eksen = (k: number, xEtiket = 'xZar') => {
  const d = zarDagilimi(k);
  return { xMin: k, xMax: 6 * k, yMax: Math.max(...d) * 1.15, xEtiket };
};

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const k = Math.round(girdi['k'] ?? 4);
  const p = girdi['p'] ?? 0.5;
  const ortalama = 3.5 * k;
  const varyans = (35 / 12) * k;
  const deger = (zar: number) => ({ k: zar, ortalama: 3.5 * zar, varyans: (35 / 12) * zar, p, entropi: entropi(p) });
  const n = (zar: number) => 5 * zar + 1;
  const steps: Step[] = [
    { id: 'tek', duration: 600, patch: { grafik: eksen(1), ...cubuklar(1), deger: deger(1) } },
    { id: 'iki', duration: 1100, patch: { grafik: eksen(2), ...cubuklar(2), deger: deger(2) } },
    { id: 'cok', duration: 1100, patch: { grafik: eksen(k), ...cubuklar(k), ...kaldir(n(2), n(k)), deger: deger(k) } },
    { id: 'egri', patch: { egri: { mu: ortalama, sigma: Math.sqrt(varyans) } } },
    {
      id: 'para',
      duration: 1100,
      patch: {
        egri: null,
        ...kaldir(n(k), 2),
        grafik: { xMin: 0, xMax: 1, yMax: 1.15, xEtiket: 'xPara' },
        'cubuk-0': { x: 0, h: p, etiket: 'yazi' },
        'cubuk-1': { x: 1, h: 1 - p, etiket: 'tura' },
      },
    },
    { id: 'entropi', patch: { olcek: { oran: entropi(p), etiket: 'entropi' } } },
    { id: 'ozet', duration: 500 },
  ];
  return { timeline: { initial: { deger: deger(1) }, steps } };
}

export default konuTanimla({
  unite: 'matematik',
  slug: 'dagilimlar',
  sira: 11,
  sahne: { tur: 'grafik' },
  onKosul: ['matematik/olasilik'],
  ilgili: ['siniflandirma/ikili-capraz-entropi', 'siniflandirma/karar-agaci', 'sinir-agi/softmax'],
  girdiler: [
    { id: 'k', min: 3, max: 8, adim: 1, varsayilan: 4 },
    { id: 'p', min: 0.05, max: 0.95, adim: 0.05, varsayilan: 0.5 },
  ],
  uret,
  defter: { hesapla: (g) => [...zarDagilimi(Math.round(g['k'] ?? 4)), entropi(g['p'] ?? 0.5)] },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'import math',
        'from collections import Counter',
        '',
        'dagilim = Counter({0: 1.0})',
        'for _ in range({k:t}):',
        '    yeni = Counter()',
        '    for t, olas in dagilim.items():',
        '        for yuz in range(1, 7):',
        '            yeni[t + yuz] += olas / 6',
        '    dagilim = yeni',
        '',
        'p = {p}',
        'H = -(p * math.log2(p)',
        '      + (1 - p) * math.log2(1 - p))',
      ],
      isaret: { tek: [4, 5], iki: [5, 6, 7, 8, 9, 10], cok: [10], egri: [10], para: [12], entropi: [13, 14], ozet: [14] },
    },
    kutuphane: {
      kutuphane: 'NumPy',
      satirlar: [
        'import numpy as np',
        '',
        'zar = np.ones(6) / 6',
        'd = np.array([1.0])',
        'for _ in range({k:t}):',
        '    d = np.convolve(d, zar)',
        'p = np.array([{p}, 1 - {p}])',
        'H = -(p * np.log2(p)).sum()',
      ],
      isaret: { tek: [3, 4], iki: [5, 6], cok: [5, 6], egri: [6], para: [7], entropi: [8], ozet: [8] },
    },
  },
});
