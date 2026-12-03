import type { StatePatch, Step } from '@root101/cekirdek';
import { konuTanimla, type Uretim } from '@/lib/konu.ts';
import { ajanlar, bitis, dagilim, izler, izYok, parcacikSurusu, PSO, yuzeyOf, type Konum } from '@/lib/suru.ts';
import { YUZEY_ADLARI } from '@/lib/yuzey.ts';

// Sahnede durulan turlar; ilk tur ayrıntılı anlatılır.
export const ANLAR = [1, 5, 10, 20, 40] as const;
const IZ_TURU = 5;

const uzunluk = (k: Konum) => Math.hypot(k.x, k.y);

export function hesapla(g: Readonly<Record<string, number>>) {
  const ad = yuzeyOf(g['yuzey'], 3);
  const w = g['w'] ?? 0.7;
  const c2 = g['c2'] ?? 1.5;
  const tohum = Math.round(g['tohum'] ?? 4);
  return { ad, w, c2, tohum, ...parcacikSurusu(ad, w, c2, tohum) };
}

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const h = hesapla(girdi);
  const tur = (n: number) => h.turlar[n - 1] ?? h.baslangic;
  const son = tur(PSO.tur);
  const yollar = [h.baslangic.konumlar, ...h.turlar.map((t) => t.konumlar)];
  const bitisi = bitis(h.ad, h.baslangic.enIyi, h.turlar.map((t) => t.enIyi));
  const yazilar = {
    'yazi-tur': { x: 344, y: 230, etiket: 'tur' },
    'yazi-deger': { x: 344, y: 256, etiket: 'enIyi' },
  };

  const steps: Step[] = [
    { id: 'suru', duration: 600 },
    { id: 'kisisel', duration: 900, patch: { 'en-iyi': { x: h.baslangic.enIyi.x, y: h.baslangic.enIyi.y } } },
  ];
  const a = h.ayrinti;
  if (a) {
    steps.push({
      id: 'hiz',
      duration: 1100,
      patch: {
        [`ajan-${a.parcacik}`]: { vurgu: 1 },
        'ajan-sonra': { x: a.sonra.x, y: a.sonra.y, renk: 'gol', vurgu: 0, opacity: 0.85 },
        'iz-hiz': { x1: a.once.x, y1: a.once.y, x2: a.sonra.x, y2: a.sonra.y },
        deger: {
          atalet: uzunluk(a.atalet),
          bilissel: uzunluk(a.bilissel),
          sosyal: uzunluk(a.sosyal),
          adim: Math.hypot(a.sonra.x - a.once.x, a.sonra.y - a.once.y),
        },
      },
    });
  }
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
        'ajan-sonra': null,
        'iz-hiz': null,
        ...ajanlar(t.konumlar),
        ...iz,
        'en-iyi': { x: t.enIyi.x, y: t.enIyi.y },
        [`nokta-${i + 1}`]: { i: n, deger: t.enIyiDeger },
        ...(i === 0 ? yazilar : {}),
        deger: { tur: n, enIyiDeger: t.enIyiDeger, dagilim: dagilim(t.konumlar, t.enIyi) },
      },
    });
    oncekiIz = iz;
    oncekiAn = n;
  });
  steps.push({
    id: bitisi.id,
    duration: 700,
    patch: { deger: { tur: PSO.tur, enIyiDeger: son.enIyiDeger, bulundugu: bitisi.bulundugu } },
  });

  const uyari = h.w >= 1 ? 'savrulma' : h.c2 === 0 ? 'yalniz' : undefined;
  return {
    timeline: {
      initial: {
        yuzey: { ad: h.ad },
        tepe: { opacity: 1 },
        ...ajanlar(h.baslangic.konumlar),
        grafik: { n: PSO.tur },
        'nokta-0': { i: 0, deger: h.baslangic.enIyiDeger },
        deger: { tur: 0, enIyiDeger: h.baslangic.enIyiDeger },
        hesap: { w: h.w, c1: PSO.c1, c2: h.c2, parcacik: PSO.parcacik },
      },
      steps,
    },
    ...(uyari ? { uyari } : {}),
  };
}

export default konuTanimla({
  unite: 'optimizasyon',
  slug: 'parcacik-surusu',
  sira: 8,
  sahne: { tur: 'yuzey', yuzeyler: YUZEY_ADLARI },
  onKosul: ['optimizasyon/tepe-tirmanma'],
  ilgili: ['optimizasyon/ari-kolonisi', 'optimizasyon/gri-kurt', 'optimizasyon/genetik-algoritma'],
  girdiler: [
    { id: 'yuzey', min: 1, max: 3, adim: 1, varsayilan: 3 },
    { id: 'w', min: 0, max: 1.2, adim: 0.05, varsayilan: 0.7 },
    { id: 'c2', min: 0, max: 3, adim: 0.1, varsayilan: 1.5 },
    { id: 'tohum', min: 1, max: 99, adim: 1, varsayilan: 4 },
  ],
  uret,
  defter: {
    hesapla: (g) => {
      const h = hesapla(g);
      const son = h.turlar[h.turlar.length - 1] ?? h.baslangic;
      return [
        ...h.baslangic.konumlar.flatMap((k) => [k.x, k.y]),
        ...h.turlar.map((t) => t.enIyiDeger),
        son.enIyi.x,
        son.enIyi.y,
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
        'w, c1, c2 = {w}, 1.5, {c2}',
        'X = [[random.uniform(-5, 5)',
        '      for _ in range(2)]',
        '     for _ in range(12)]',
        'V = [[random.uniform(-1, 1)',
        '      for _ in range(2)]',
        '     for _ in range(12)]',
        'P = [x[:] for x in X]',
        'g = max(P, key=f)',
        '',
        'def adim(x, v, p):',
        '    for d in range(2):',
        '        r1 = random.random()',
        '        r2 = random.random()',
        '        v[d] = (w * v[d]',
        '            + c1 * r1 * (p[d] - x[d])',
        '            + c2 * r2 * (g[d] - x[d]))',
        '        v[d] = max(-2, min(2, v[d]))',
        '        x[d] = k(x[d] + v[d])',
        '',
        'for tur in range(40):',
        '    for x, v, p in zip(X, V, P):',
        '        adim(x, v, p)',
        '    for i, x in enumerate(X):',
        '        if f(x) > f(P[i]):',
        '            P[i] = x[:]',
        '    g = max(P + [g], key=f)',
        'print(g, f(g))',
      ],
      isaret: {
        suru: [5, 7, 8, 9, 10, 11, 12],
        kisisel: [13, 14],
        hiz: [16, 17, 18, 19, 20, 21, 22, 23, 24],
        tur: [26, 27, 28, 29, 30, 31, 32],
        zirve: [33],
        yaklasti: [33],
        takildi: [33],
        bastan: [33],
      },
    },
    kutuphane: {
      kutuphane: 'PySwarms',
      satirlar: [
        'import numpy as np',
        'import pyswarms as ps',
        '# f(p): p noktasının yüksekliği',
        '',
        '# PySwarms en küçüğü arar: eksi f',
        'def maliyet(X):',
        '    return -np.array(',
        '        [f(p) for p in X])',
        '',
        'sinir = (np.full(2, -5.0),',
        '         np.full(2, 5.0))',
        'pso = ps.single.GlobalBestPSO(',
        '    n_particles=12, dimensions=2,',
        "    options={'w': {w}, 'c1': 1.5,",
        "             'c2': {c2}},",
        '    bounds=sinir)',
        'm, g = pso.optimize(maliyet,',
        '                    iters=40)',
        'print(g, -m)',
      ],
      isaret: {
        suru: [12, 13, 16],
        kisisel: [6, 7, 8],
        hiz: [14, 15],
        tur: [17, 18],
        zirve: [19],
        yaklasti: [19],
        takildi: [19],
        bastan: [19],
      },
    },
  },
});
