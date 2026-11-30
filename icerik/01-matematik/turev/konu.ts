import type { Step } from '@root101/cekirdek';
import { konuTanimla, esitMi, type Alet, type Uretim } from '@/lib/konu.ts';

// İnişli çıkışlı bir eğri: tepesi ve çukuru olsun ki eğimin işareti değişsin.
export const f = (x: number): number => 4 + 2.2 * Math.sin(1.1 * x);
export const turev = (x: number): number => 2.42 * Math.cos(1.1 * x);
export const KUCULTME = 3;

// Kesenin eğimi: iki noktadan geçen doğrunun eğimi. h küçüldükçe teğetin eğimine yaklaşır.
export const kesenEgimi = (x: number, h: number): number => (f(x + h) - f(x)) / h;

export function egimler(x0: number, h0: number): number[] {
  return Array.from({ length: KUCULTME + 1 }, (_, k) => kesenEgimi(x0, h0 / 2 ** k));
}

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const x0 = girdi['x0'] ?? 2;
  const h0 = girdi['h'] ?? 1.5;
  const deger = (h: number) => ({ x: x0, h, kesenEgim: kesenEgimi(x0, h), turev: turev(x0) });
  const hesap = (h: number) => ({ fx0: f(x0), fxh: f(x0 + h) });
  const steps: Step[] = [
    { id: 'egri', duration: 400 },
    { id: 'p', patch: { 'isaret-p': { w: x0, etiket: 'p' } } },
    { id: 'q', patch: { 'isaret-q': { w: x0 + h0, etiket: 'q', sag: 1 } } },
    { id: 'kesen', patch: { 'cizgi-kesen': { w1: x0, w2: x0 + h0, renk: 'gol' } } },
  ];
  for (let k = 1; k <= KUCULTME; k++) {
    const h = h0 / 2 ** k;
    steps.push({
      id: `kucult@${k}`,
      duration: 1100,
      patch: { 'isaret-q': { w: x0 + h }, 'cizgi-kesen': { w2: x0 + h }, deger: deger(h), hesap: hesap(h) },
    });
  }
  steps.push(
    { id: 'teget', duration: 1000, patch: { 'cizgi-kesen': null, 'isaret-q': null, 'cizgi-teget': { w: x0, g: turev(x0) } } },
    { id: 'egim', duration: 500 },
  );
  const t = turev(x0);
  const uyari = Math.abs(t) < 0.05 ? 'duz' : undefined;
  return { timeline: { initial: { deger: deger(h0), hesap: hesap(h0) }, steps }, ...(uyari ? { uyari } : {}) };
}

// P eğri boyunca kaydırılır; Q, P'ye olan uzaklığı yani başlangıçtaki h ile birlikte kayar. Q yalnızca h
// küçülmeye başlamadan önce tutulur, çünkü girdi başlangıçtaki h'dir.
const turevAletleri: readonly Alet[] = [
  { id: 'p', girdiler: ['x0'], yon: 'x', yer: (g, f) => (f['isaret-p'] ? { x: g['x0'] ?? 0 } : null), tasi: (n) => ({ x0: n.x }) },
  {
    id: 'q',
    girdiler: ['h'],
    yon: 'x',
    yer: (g, f) => {
      const w = f['isaret-q']?.['w'];
      return typeof w === 'number' && esitMi(w, (g['x0'] ?? 0) + (g['h'] ?? 0)) ? { x: w } : null;
    },
    tasi: (n, g) => ({ h: n.x - (g['x0'] ?? 0) }),
  },
];

export default konuTanimla({
  unite: 'matematik',
  slug: 'turev',
  sira: 7,
  sahne: { tur: 'arazi', arazi: { wMin: 0, wMax: 6.5, yMax: 8, f, bayrak: false } },
  onKosul: [],
  ilgili: ['matematik/zincir-kurali', 'matematik/gradyan', 'ornekten-ogrenmek/gradyan-inisi'],
  girdiler: [
    { id: 'x0', min: 0.5, max: 5, adim: 0.5, varsayilan: 2 },
    { id: 'h', min: 0.5, max: 1.5, adim: 0.25, varsayilan: 1.5 },
  ],
  aletler: turevAletleri,
  uret,
  defter: { hesapla: (g) => [...egimler(g['x0'] ?? 2, g['h'] ?? 1.5), turev(g['x0'] ?? 2)] },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'import math',
        '',
        'def f(x):',
        '    return 4 + 2.2 * math.sin(1.1 * x)',
        'x = {x0}',
        'h = {h}',
        'for _ in range(4):',
        '    egim = (f(x + h) - f(x)) / h',
        '    print(h, egim)',
        '    h = h / 2',
      ],
      isaret: { egri: [3, 4], p: [5], q: [6], kesen: [8], kucult: [7, 8, 9, 10], teget: [8], egim: [9] },
    },
    kutuphane: {
      kutuphane: 'SymPy',
      satirlar: [
        'import sympy as sp',
        '',
        "x = sp.symbols('x')",
        'f = 4 + 2.2 * sp.sin(1.1 * x)',
        'turev = sp.diff(f, x)',
        '',
        'print(turev.subs(x, {x0}))',
      ],
      isaret: { egri: [4], p: [3], q: [3], kesen: [4], kucult: [4], teget: [5], egim: [7] },
    },
  },
});
