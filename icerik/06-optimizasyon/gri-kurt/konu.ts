import type { StatePatch, Step } from '@root101/cekirdek';
import { konuTanimla, type Uretim } from '@/lib/konu.ts';
import { ajanlar, bitis, dagilim, griKurt, izler, izYok, KURT, yuzeyOf, type Konum } from '@/lib/suru.ts';
import { YUZEY_ADLARI } from '@/lib/yuzey.ts';

// Sahnede durulan turlar; ilk tur ayrıntılı anlatılır.
export const ANLAR = [1, 5, 10, 20, 40] as const;
const IZ_TURU = 5;

// Liderlerin adları ve renkleri: alfa kırmızı, beta mavi, delta mürekkep.
const LIDERLER = [
  { ad: 'alfa', renk: 'rota' },
  { ad: 'beta', renk: 'gol' },
  { ad: 'delta', renk: 'murekkep' },
] as const;

const liderPatch = (liderler: readonly Konum[]): StatePatch =>
  Object.fromEntries(LIDERLER.map((l, i) => [`ajan-${l.ad}`, liderler[i] ? { x: liderler[i].x, y: liderler[i].y, renk: l.renk, vurgu: i === 0 ? 1 : 0, opacity: 1 } : null]));

export function hesapla(g: Readonly<Record<string, number>>) {
  const ad = yuzeyOf(g['yuzey'], 3);
  const a0 = g['a0'] ?? 2;
  const tohum = Math.round(g['tohum'] ?? 1);
  return { ad, a0, tohum, ...griKurt(ad, a0, tohum) };
}

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const h = hesapla(girdi);
  const tur = (n: number) => h.turlar[n - 1] ?? h.baslangic;
  const son = tur(KURT.tur);
  const alfa = (t: { liderler: readonly Konum[] }) => t.liderler[0] ?? { x: 0, y: 0 };
  const yollar = [h.baslangic.konumlar, ...h.turlar.map((t) => t.konumlar)];
  const bitisi = bitis(h.ad, alfa(h.baslangic), h.turlar.map(alfa));
  const yazilar = {
    'yazi-tur': { x: 344, y: 230, etiket: 'tur' },
    'yazi-deger': { x: 344, y: 256, etiket: 'enIyi' },
    'yazi-a': { x: 344, y: 282, etiket: 'a' },
  };
  const b = h.baslangic;

  const steps: Step[] = [
    { id: 'kurtlar', duration: 600 },
    {
      id: 'lider',
      duration: 900,
      patch: {
        ...liderPatch(b.liderler),
        'en-iyi': { x: alfa(b).x, y: alfa(b).y },
        deger: { fAlfa: b.liderDegerleri[0] ?? 0, fBeta: b.liderDegerleri[1] ?? 0, fDelta: b.liderDegerleri[2] ?? 0 },
      },
    },
  ];
  const k = h.ayrinti;
  if (k) {
    const tahminler: Record<string, Record<string, number | string>> = {};
    k.tahminler.forEach((t, j) => {
      const l = b.liderler[j];
      const renk = LIDERLER[j]?.renk ?? 'gol';
      tahminler[`ajan-tahmin-${j}`] = { x: t.x, y: t.y, renk, vurgu: 0, opacity: 0.55 };
      if (l) tahminler[`iz-tahmin-${j}`] = { x1: l.x, y1: l.y, x2: t.x, y2: t.y };
    });
    steps.push({
      id: 'kusatma',
      duration: 1200,
      patch: {
        [`ajan-${k.kurt}`]: { vurgu: 1 },
        ...tahminler,
        'ajan-sonra': { x: k.sonra.x, y: k.sonra.y, renk: 'pirinc', vurgu: 1, opacity: 0.85 },
        'iz-sonra': { x1: k.once.x, y1: k.once.y, x2: k.sonra.x, y2: k.sonra.y },
        deger: { a: h.a0, adim: Math.hypot(k.sonra.x - k.once.x, k.sonra.y - k.once.y) },
      },
    });
  }
  const ayrintiYok: StatePatch = {
    'ajan-sonra': null,
    'iz-sonra': null,
    ...Object.fromEntries([0, 1, 2].flatMap((j) => [[`ajan-tahmin-${j}`, null], [`iz-tahmin-${j}`, null]])),
  };

  let oncekiIz: StatePatch = {};
  let oncekiAn = 0;
  ANLAR.forEach((n, i) => {
    const t = tur(n);
    // Her durakta yalnızca son turların yolları çizilir; uzun yollar haritayı karalar.
    const iz = izler(yollar, Math.max(oncekiAn, n - IZ_TURU), n);
    steps.push({
      id: `tur@${i + 1}`,
      duration: 1000,
      patch: {
        ...izYok(oncekiIz),
        ...(i === 0 ? ayrintiYok : {}),
        ...ajanlar(t.konumlar),
        ...iz,
        ...liderPatch(t.liderler),
        'en-iyi': { x: alfa(t).x, y: alfa(t).y },
        [`nokta-${i + 1}`]: { i: n, deger: t.liderDegerleri[0] ?? 0 },
        ...(i === 0 ? yazilar : {}),
        deger: { tur: n, a: t.a, enIyiDeger: t.liderDegerleri[0] ?? 0, dagilim: dagilim(t.konumlar, alfa(t)) },
      },
    });
    oncekiIz = iz;
    oncekiAn = n;
  });
  steps.push({
    id: bitisi.id,
    duration: 700,
    patch: { deger: { tur: KURT.tur, a: son.a, enIyiDeger: son.liderDegerleri[0] ?? 0, bulundugu: bitisi.bulundugu } },
  });

  const uyari = h.a0 < 1 ? 'erken' : h.a0 >= 3 ? 'savruk' : undefined;
  return {
    timeline: {
      initial: {
        yuzey: { ad: h.ad },
        tepe: { opacity: 1 },
        ...ajanlar(b.konumlar),
        grafik: { n: KURT.tur },
        'nokta-0': { i: 0, deger: b.liderDegerleri[0] ?? 0 },
        deger: { tur: 0, a: h.a0, enIyiDeger: b.liderDegerleri[0] ?? 0 },
        hesap: { a0: h.a0, kurt: KURT.kurt },
      },
      steps,
    },
    ...(uyari ? { uyari } : {}),
  };
}

export default konuTanimla({
  unite: 'optimizasyon',
  slug: 'gri-kurt',
  sira: 11,
  sahne: { tur: 'yuzey', yuzeyler: YUZEY_ADLARI },
  onKosul: ['optimizasyon/parcacik-surusu'],
  ilgili: ['optimizasyon/ari-kolonisi', 'optimizasyon/tavlama', 'optimizasyon/genetik-algoritma'],
  girdiler: [
    { id: 'yuzey', min: 1, max: 3, adim: 1, varsayilan: 3 },
    { id: 'a0', min: 0.5, max: 4, adim: 0.5, varsayilan: 2 },
    { id: 'tohum', min: 1, max: 99, adim: 1, varsayilan: 1 },
  ],
  uret,
  defter: {
    hesapla: (g) => {
      const h = hesapla(g);
      const son = h.turlar[h.turlar.length - 1] ?? h.baslangic;
      return [
        ...h.baslangic.konumlar.flatMap((k) => [k.x, k.y]),
        ...h.turlar.map((t) => t.liderDegerleri[0] ?? 0),
        ...son.liderler.flatMap((k) => [k.x, k.y]),
        ...son.konumlar.flatMap((k) => [k.x, k.y]),
      ];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'import random',
        '# f(p): p noktasının yüksekliği',
        "# k(v): v'yi −5 ile 5 arasına çeker",
        '',
        'random.seed({tohum:t})',
        'a0 = {a0}',
        'X = [[random.uniform(-5, 5)',
        '      for _ in range(2)]',
        '     for _ in range(10)]',
        '',
        'def liderler(noktalar):',
        '    s = sorted(noktalar, key=f,',
        '               reverse=True)',
        '    return [p[:] for p in s[:3]]',
        '',
        'def tahmin(l, x):',
        '    A = 2 * a * random.random() - a',
        '    C = 2 * random.random()',
        '    return l - A * abs(C * l - x)',
        '',
        'L = liderler(X)',
        'for tur in range(40):',
        '    a = a0 * (1 - tur / 40)',
        '    for x in X:',
        '        for d in range(2):',
        '            t = [tahmin(l[d], x[d])',
        '                 for l in L]',
        '            x[d] = k(sum(t) / 3)',
        '    L = liderler(X + L)',
        'print(L[0], f(L[0]))',
      ],
      isaret: {
        kurtlar: [5, 7, 8, 9],
        lider: [11, 12, 13, 14, 21],
        kusatma: [16, 17, 18, 19, 25, 26, 27, 28],
        tur: [22, 23, 24, 29],
        zirve: [30],
        yaklasti: [30],
        takildi: [30],
        bastan: [30],
      },
    },
    kutuphane: {
      kutuphane: 'MEALPY',
      satirlar: [
        'from mealpy import GWO, FloatVar',
        '# f(p): p noktasının yüksekliği',
        '',
        'problem = {',
        "    'obj_func': f,",
        "    'bounds': FloatVar(",
        '        lb=(-5.0, -5.0),',
        '        ub=(5.0, 5.0)),',
        "    'minmax': 'max',",
        '}',
        "# MEALPY'de a hep 2'den başlar",
        'model = GWO.OriginalGWO(',
        '    epoch=40, pop_size=10)',
        'en_iyi = model.solve(',
        '    problem, seed={tohum:t})',
        'print(en_iyi.solution,',
        '      en_iyi.target.fitness)',
      ],
      isaret: {
        kurtlar: [6, 7, 8, 13],
        lider: [12],
        kusatma: [11, 12],
        tur: [13, 14, 15],
        zirve: [16, 17],
        yaklasti: [16, 17],
        takildi: [16, 17],
        bastan: [16, 17],
      },
    },
  },
});
