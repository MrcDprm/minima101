import type { Step } from '@root101/cekirdek';
import { enBuyuguSec } from '@/lib/genetik.ts';
import { konuTanimla, type Uretim } from '@/lib/konu.ts';
import { ARALIK, GENEL_TEPE, TEPELER, topAleti, UYGUNLUK_ARAZISI, uygunluk } from '@/lib/yerel-arama.ts';

// Kaba kuvvet: aralığa eşit aralıklı n aday konur, en uygunu seçilir.
export function tarama(n: number): { xs: number[]; enIyi: number } {
  const xs = Array.from({ length: n }, (_, i) => ARALIK.min + ((ARALIK.max - ARALIK.min) * i) / (n - 1));
  return { xs, enIyi: xs[enBuyuguSec(xs.map(uygunluk))] ?? ARALIK.min };
}

const [yerel1, yerel2, genel] = TEPELER;

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const x = girdi['x'] ?? 3;
  const n = Math.round(girdi['n'] ?? 5);
  const { xs, enIyi } = tarama(n);
  const deger = {
    x,
    fx: uygunluk(x),
    n,
    enIyiX: enIyi,
    enIyiF: uygunluk(enIyi),
    genelX: genel.merkez,
    genelF: GENEL_TEPE,
    fark: GENEL_TEPE - uygunluk(enIyi),
    yerel1X: yerel1.merkez,
    yerel1F: uygunluk(yerel1.merkez),
    yerel2X: yerel2.merkez,
    yerel2F: uygunluk(yerel2.merkez),
  };
  const izler = Object.fromEntries(xs.map((w, i) => [`iz-${i}`, { w }]));
  const steps: Step[] = [
    { id: 'arazi', duration: 500 },
    { id: 'aday', duration: 900, patch: { top: { w: x } } },
    {
      id: 'yerel',
      patch: {
        top: null,
        'isaret-yerel1': { w: yerel1.merkez, etiket: 'yerel' },
        'isaret-yerel2': { w: yerel2.merkez, etiket: 'yerel' },
      },
    },
    { id: 'genel', patch: { 'isaret-yerel1': { opacity: 0.35 }, 'isaret-yerel2': { opacity: 0.35 } } },
    { id: 'tarama', duration: 900, patch: { 'isaret-yerel1': null, 'isaret-yerel2': null, ...izler } },
    // Adaylardan biri tam genel tepeye düştüyse fark sıfırdır; o zaman ayrı bir metin anlatılır.
    { id: deger.fark < 1e-9 ? 'isabet' : 'sonuc', duration: 900, patch: { top: { w: enIyi } } },
    { id: 'ters', duration: 500 },
  ];
  return { timeline: { initial: { deger, hesap: deger }, steps }, ...(n >= 20 ? { uyari: 'pahali' } : {}) };
}

export default konuTanimla({
  unite: 'optimizasyon',
  slug: 'optimizasyon-arazisi',
  sira: 1,
  sahne: { tur: 'arazi', arazi: UYGUNLUK_ARAZISI },
  onKosul: ['ornekten-ogrenmek/gradyan-inisi'],
  ilgili: ['optimizasyon/tepe-tirmanma', 'optimizasyon/genetik-algoritma', 'ornekten-ogrenmek/kayip-fonksiyonu'],
  girdiler: [
    { id: 'x', min: 0, max: 10, adim: 0.1, varsayilan: 3 },
    { id: 'n', min: 3, max: 30, adim: 1, varsayilan: 5 },
  ],
  aletler: [topAleti('x', 3)],
  uret,
  defter: {
    hesapla: (g) => {
      const { xs, enIyi } = tarama(Math.round(g['n'] ?? 5));
      return [uygunluk(g['x'] ?? 3), ...xs, enIyi, uygunluk(enIyi)];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'import math',
        '',
        'TEPELER = [(1.5, 0.7, 0.45),',
        '           (4.5, 0.8, 0.7),',
        '           (8.0, 0.9, 1.0)]',
        '',
        'def f(x):',
        '    return sum(h * math.exp(',
        '        -(x - m) ** 2 / (2 * s * s))',
        '        for m, s, h in TEPELER)',
        '',
        'print(f({x}))',
        'n = {n:t}',
        'xs = [10 * i / (n - 1)',
        '      for i in range(n)]',
        'en_iyi = max(xs, key=f)',
        'print(en_iyi, f(en_iyi))',
      ],
      isaret: { arazi: [3, 4, 5, 7, 8, 9, 10], aday: [12], yerel: [3, 4], genel: [5], tarama: [13, 14, 15], sonuc: [16, 17], isabet: [16, 17], ters: [16] },
    },
    kutuphane: {
      kutuphane: 'NumPy',
      satirlar: [
        'import numpy as np',
        '',
        'm = np.array([1.5, 4.5, 8.0])',
        's = np.array([0.7, 0.8, 0.9])',
        'h = np.array([0.45, 0.7, 1.0])',
        '',
        'def f(x):',
        '    x = np.asarray(x)[..., None]',
        '    return (h * np.exp(-(x - m) ** 2',
        '            / (2 * s ** 2))).sum(-1)',
        '',
        'print(f({x}))',
        'xs = np.linspace(0, 10, {n:t})',
        'i = np.argmax(f(xs))',
        'print(xs[i], f(xs[i]))',
      ],
      isaret: { arazi: [3, 4, 5, 7, 8, 9, 10], aday: [12], yerel: [3, 4, 5], genel: [5], tarama: [13], sonuc: [14, 15], isabet: [14, 15], ters: [14] },
    },
  },
});
