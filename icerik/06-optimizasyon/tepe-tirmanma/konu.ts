import type { StatePatch, Step } from '@root101/cekirdek';
import { konuTanimla, type Uretim } from '@/lib/konu.ts';
import { ARALIK, genelTepedeMi, tepeTirman, topAleti, UYGUNLUK_ARAZISI, uygunluk, yenidenBaslat, zirveyeYakinMi } from '@/lib/yerel-arama.ts';

// Adım adım gösterilen en fazla hareket; daha uzun tırmanışlarda kalanı tek adımda geçilir.
export const GOSTERILEN = 6;
export const YENIDEN = 5;

const kirp = (x: number) => Math.min(ARALIK.max, Math.max(ARALIK.min, x));

// x'in iki komşusu. Daha iyi olan ve x'ten de iyiyse rota renginde; diğerleri göl renginde.
// Kenarda komşu x'in kendisine düşer ve çizilmez.
function komsular(x: number, d: number): StatePatch {
  const sol = kirp(x - d);
  const sag = kirp(x + d);
  const aday = uygunluk(sol) >= uygunluk(sag) ? sol : sag;
  const iyi = uygunluk(aday) > uygunluk(x);
  const nokta = (w: number) => (w === x ? null : { w, renk: iyi && w === aday ? 'rota' : 'gol' });
  return { 'isaret-sol': nokta(sol), 'isaret-sag': nokta(sag) };
}

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const x0 = girdi['x0'] ?? 3;
  const d = girdi['d'] ?? 0.5;
  const tohum = Math.round(girdi['tohum'] ?? 1);
  const yol = tepeTirman(x0, d);
  const hareket = yol.length - 1;
  const x = (i: number) => yol[Math.min(i, hareket)] ?? x0;
  const son = x(hareket);
  const deger = (i: number) => {
    const sol = kirp(x(i) - d);
    const sag = kirp(x(i) + d);
    return { adim: i, x: x(i), fx: uygunluk(x(i)), d, sol, sag, fSol: uygunluk(sol), fSag: uygunluk(sag), hareket };
  };
  const nokta = (i: number): StatePatch => ({ [`nokta-${i}`]: { i, kayip: uygunluk(x(i)) } });

  const steps: Step[] = [
    { id: 'baslangic', duration: 500 },
    { id: 'komsu', patch: { ...komsular(x0, d), deger: deger(0), hesap: deger(0) } },
  ];
  const adimSayisi = Math.min(hareket, GOSTERILEN);
  for (let i = 1; i <= adimSayisi; i++) {
    steps.push({
      id: i === 1 ? 'adim' : `tekrar@${i}`,
      duration: 900,
      patch: { top: { w: x(i) }, [`iz-${i - 1}`]: { w: x(i - 1) }, ...komsular(x(i), d), ...nokta(i), deger: deger(i), hesap: deger(i) },
    });
  }
  if (hareket > GOSTERILEN) {
    const izler = Object.fromEntries(Array.from({ length: hareket - GOSTERILEN }, (_, k) => [`iz-${GOSTERILEN + k}`, { w: x(GOSTERILEN + k) }]));
    // Tek seferde geçilen adımların her biri köşedeki grafiğe de nokta olarak düşer; grafikte boşluk kalmaz.
    const noktalar = Object.assign({}, ...Array.from({ length: hareket - GOSTERILEN }, (_, k) => nokta(GOSTERILEN + 1 + k))) as StatePatch;
    steps.push({ id: 'devam', duration: 1100, patch: { top: { w: son }, ...izler, ...komsular(son, d), ...noktalar, deger: deger(hareket), hesap: deger(hareket) } });
  }
  // Genel tepenin üstünde ama zirvenin yakınında değilse adım boyu zirvenin üstünden atlıyor demektir.
  const sonuc = zirveyeYakinMi(son) ? 'zirve' : genelTepedeMi(son) ? 'yamac' : 'takildi';
  steps.push({ id: sonuc, duration: 600 });

  // Rastgele yeniden başlatma: beş farklı başlangıçtan tırmanılır, en yükseğe varan seçilir.
  const denemeler = yenidenBaslat(tohum, YENIDEN, d);
  const enIyi = denemeler.reduce((a, b) => (uygunluk(b.son) > uygunluk(a.son) ? b : a));
  const genele = denemeler.filter((s) => genelTepedeMi(s.son)).length;
  const temizle = Object.fromEntries(Array.from({ length: hareket }, (_, i) => [`iz-${i}`, null]));
  const bitisler = Object.fromEntries(denemeler.map((s, i) => [`isaret-deneme${i}`, { w: s.son, renk: genelTepedeMi(s.son) ? 'rota' : 'gol' }]));
  steps.push({
    id: 'yeniden',
    duration: 1100,
    patch: {
      ...temizle,
      'isaret-sol': null,
      'isaret-sag': null,
      ...bitisler,
      top: { w: enIyi.son },
      deger: { ...deger(hareket), yeniden: YENIDEN, genele, enIyiX: enIyi.son, enIyiF: uygunluk(enIyi.son) },
    },
  });

  return {
    timeline: {
      initial: { top: { w: x0 }, grafik: { n: Math.max(1, hareket), ust: 1.1 }, ...nokta(0), deger: deger(0), hesap: deger(0) },
      steps,
    },
    ...(d >= 1.5 ? { uyari: 'iri' } : {}),
  };
}

export default konuTanimla({
  unite: 'optimizasyon',
  slug: 'tepe-tirmanma',
  sira: 2,
  sahne: { tur: 'arazi', arazi: UYGUNLUK_ARAZISI },
  onKosul: ['optimizasyon/optimizasyon-arazisi'],
  ilgili: ['optimizasyon/tavlama', 'ornekten-ogrenmek/gradyan-inisi', 'arama/sezgisel'],
  girdiler: [
    { id: 'x0', min: 0, max: 10, adim: 0.1, varsayilan: 3 },
    { id: 'd', min: 0.4, max: 2, adim: 0.1, varsayilan: 0.5 },
    { id: 'tohum', min: 1, max: 99, adim: 1, varsayilan: 1 },
  ],
  aletler: [topAleti('x0', 3)],
  uret,
  defter: {
    hesapla: (g) => {
      const d = g['d'] ?? 0.5;
      return [...tepeTirman(g['x0'] ?? 3, d), ...yenidenBaslat(Math.round(g['tohum'] ?? 1), YENIDEN, d).map((s) => s.son)];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'import random',
        '# f: optimizasyon arazisi konusundaki',
        '',
        'def tirman(x, d):',
        '    while True:',
        '        sol = max(0, x - d)',
        '        sag = min(10, x + d)',
        '        aday = max(sol, sag, key=f)',
        '        if f(aday) <= f(x):',
        '            return x',
        '        x = aday',
        '',
        'x = tirman({x0}, {d})',
        'print(x, f(x))',
        '',
        'random.seed({tohum:t})',
        'sonlar = [tirman(',
        '    random.uniform(0, 10), {d})',
        '    for _ in range(5)]',
        'print(max(sonlar, key=f))',
      ],
      isaret: {
        baslangic: [13],
        komsu: [6, 7, 8],
        adim: [9, 11],
        tekrar: [5, 6, 7, 8, 9, 11],
        devam: [5, 11],
        zirve: [9, 10],
        yamac: [9, 10],
        takildi: [9, 10],
        yeniden: [16, 17, 18, 19, 20],
      },
    },
    kutuphane: {
      kutuphane: 'SciPy',
      satirlar: [
        'from scipy.optimize import minimize',
        '# f: optimizasyon arazisi konusundaki',
        '',
        '# minimize en küçüğü arar; eksi f',
        '# en büyük f demektir.',
        'sonuc = minimize(lambda x: -f(x[0]),',
        '                 x0=[{x0}],',
        "                 method='Nelder-Mead')",
        'print(sonuc.x[0], -sonuc.fun)',
      ],
      isaret: { baslangic: [7], komsu: [8], adim: [6, 8], tekrar: [8], devam: [8], zirve: [9], yamac: [9], takildi: [9], yeniden: [6, 7] },
    },
  },
});
