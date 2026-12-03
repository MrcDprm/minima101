import type { StatePatch, Step } from '@root101/cekirdek';
import { enBuyuguSec, GERCEK_GA, gercekEvrim } from '@/lib/genetik.ts';
import { konuTanimla, type Uretim } from '@/lib/konu.ts';
import { AG_KENAR, AG_YER, AGIRLIK_ADLARI, agKenar, ileri, type AgAgirlik } from '@/lib/kucuk-ag.ts';

// 5. ünitedeki 2-2-1 ağı XOR'u öğrenir, ama gradyan yerine genetik algoritmayla. Bir birey ağın 9 sayısıdır:
// sırasıyla w11, w21, b1, w12, w22, b2, v1, v2, c. Uygunluk 1 eksi dört XOR girdisindeki ortalama kare hata.
export const XOR = [
  [0, 0, 0],
  [0, 1, 1],
  [1, 0, 1],
  [1, 1, 0],
] as const;
export const NESILLER = [1, 10, 25, 50, 100] as const;

const agOf = (k: readonly number[]): AgAgirlik => Object.fromEntries(AGIRLIK_ADLARI.map((ad, i) => [ad, k[i] ?? 0])) as AgAgirlik;
export const ciktilar = (k: readonly number[]): number[] => XOR.map(([a, b]) => ileri(agOf(k), a, b).y);
export const agUygunlugu = (k: readonly number[]): number => 1 - ciktilar(k).reduce((t, y, i) => t + (y - (XOR[i]?.[2] ?? 0)) ** 2, 0) / XOR.length;
export const dogruSayisi = (k: readonly number[]): number => ciktilar(k).filter((y, i) => (y >= 0.5 ? 1 : 0) === XOR[i]?.[2]).length;

export function hesapla(g: Readonly<Record<string, number>>) {
  const oran = g['oran'] ?? 0.2;
  const sapma = g['sapma'] ?? 0.5;
  const tohum = Math.round(g['tohum'] ?? 1);
  const { nesiller, ilkCocuk } = gercekEvrim(AGIRLIK_ADLARI.length, agUygunlugu, oran, sapma, tohum);
  const enIyi = (n: number) => {
    const nufus = nesiller[n] ?? [];
    return nufus[enBuyuguSec(nufus.map(agUygunlugu))] ?? [];
  };
  // Ağın dört girdinin hepsini doğru sınıfladığı ilk nesil; hiç sınıflamadıysa 0.
  const cozdugu = Array.from({ length: GERCEK_GA.nesil }, (_, i) => i + 1).find((n) => dogruSayisi(enIyi(n)) === XOR.length) ?? 0;
  return { oran, sapma, tohum, nesiller, ilkCocuk, enIyi, cozdugu };
}

// Bireyin ağırlıkları kenarlarda, sabitleri düğüm adlarında; çıktıları alttaki yazıda.
function agCiz(k: readonly number[], nesil: number): StatePatch {
  const w = agOf(k);
  const y = ciktilar(k);
  return {
    ...Object.fromEntries(AG_KENAR.map(([id]) => Object.entries(agKenar(id, w[id]))[0] ?? [`kenar-${id}`, null])),
    deger: { nesil, uygunluk: agUygunlugu(k), dogru: dogruSayisi(k), b1: w.b1, b2: w.b2, c: w.c, y00: y[0] ?? 0, y01: y[1] ?? 0, y10: y[2] ?? 0, y11: y[3] ?? 0 },
  };
}

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const h = hesapla(girdi);
  const ilk = h.nesiller[0] ?? [];
  const c = h.ilkCocuk;
  const ilkUygun = ilk.map(agUygunlugu);
  const dugumler: StatePatch = {
    'dugum-x1': { ...AG_YER.x1, ad: 'x1', yer: 'sol' },
    'dugum-x2': { ...AG_YER.x2, ad: 'x2', yer: 'sol' },
    'dugum-h1': { ...AG_YER.h1, ad: 'h1', yer: 'ust' },
    'dugum-h2': { ...AG_YER.h2, ad: 'h2', yer: 'alt' },
    'dugum-y': { ...AG_YER.y, ad: 'y', yer: 'ust' },
    'yazi-ciktilar': { x: 280, y: 324, etiket: 'ciktilar' },
  };
  const son = h.enIyi(GERCEK_GA.nesil);
  const steps: Step[] = [
    { id: 'ag', duration: 700 },
    { id: 'nufus', duration: 900, patch: agCiz(h.enIyi(0), 0) },
    {
      id: 'cocuk',
      duration: 1000,
      patch: {
        ...agCiz(c.mutasyonlu, 1),
        deger: {
          ...(agCiz(c.mutasyonlu, 1)['deger'] ?? {}),
          anneF: ilkUygun[c.anne.kazanan] ?? 0,
          babaF: ilkUygun[c.baba.kazanan] ?? 0,
          kesim: c.kesim,
          degisen: c.degisen.length,
        },
      },
    },
    ...NESILLER.map((n, i) => ({ id: `nesil@${i + 1}`, duration: 1000, patch: agCiz(h.enIyi(n), n) })),
    {
      // Elitizm doğru sayısını değil uygunluğu korur: önce çözüp sonra bir girdiyi kaybeden deneme ayrı biter.
      id: dogruSayisi(son) === XOR.length ? 'cozdu' : h.cozdugu ? 'kaybetti' : 'cozemedi',
      duration: 700,
      patch: { deger: { ...(agCiz(son, GERCEK_GA.nesil)['deger'] ?? {}), cozdugu: h.cozdugu } },
    },
    { id: 'karsilastir', duration: 600 },
  ];
  const uyari = h.oran === 0 ? 'mutasyonsuz' : h.sapma >= 1.5 ? 'iri' : undefined;
  return {
    timeline: {
      initial: { ...dugumler, ...agCiz(ilk[0] ?? [], 0), hesap: { oran: h.oran, sapma: h.sapma, nufus: GERCEK_GA.nufus } },
      steps,
    },
    ...(uyari ? { uyari } : {}),
  };
}

export default konuTanimla({
  unite: 'optimizasyon',
  slug: 'ga-ile-ag',
  sira: 7,
  sahne: { tur: 'ag' },
  onKosul: ['optimizasyon/genetik-algoritma', 'sinir-agi/egitim-dongusu'],
  ilgili: ['sinir-agi/geri-yayilim', 'sinir-agi/xor', 'optimizasyon/secim'],
  girdiler: [
    { id: 'oran', min: 0, max: 0.5, adim: 0.05, varsayilan: 0.2 },
    { id: 'sapma', min: 0.1, max: 2, adim: 0.1, varsayilan: 0.5 },
    { id: 'tohum', min: 1, max: 99, adim: 1, varsayilan: 1 },
  ],
  uret,
  defter: {
    hesapla: (g) => {
      const h = hesapla(g);
      return [
        ...(h.nesiller[0]?.[0] ?? []),
        ...h.nesiller.map((_, n) => agUygunlugu(h.enIyi(n))),
        ...h.enIyi(GERCEK_GA.nesil),
        h.cozdugu,
      ];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'import math, random',
        'X = [(0, 0), (0, 1), (1, 0), (1, 1)]',
        'T = [0, 1, 1, 0]',
        's = lambda z: 1 / (1 + math.exp(-z))',
        '',
        'def ileri(w, a, b):',
        '    h = s(w[0]*a + w[1]*b + w[2])',
        '    g = s(w[3]*a + w[4]*b + w[5])',
        '    return s(w[6]*h + w[7]*g + w[8])',
        'def uygun(w):',
        '    e = [(ileri(w, a, b) - t) ** 2',
        '         for (a, b), t in zip(X, T)]',
        '    return 1 - sum(e) / 4',
        'def turnuva():',
        '    a, b = random.choices(nufus, k=2)',
        '    return max(a, b, key=uygun)',
        'def mutasyon(c):',
        '    return [x + random.gauss(0, {sapma})',
        '            if random.random() < {oran}',
        '            else x for x in c]',
        '',
        'random.seed({tohum:t})',
        'nufus = [[random.uniform(-1, 1)',
        '          for _ in range(9)]',
        '         for _ in range(20)]',
        'for nesil in range(100):',
        '    yeni = [max(nufus, key=uygun)]',
        '    while len(yeni) < 20:',
        '        a, b = turnuva(), turnuva()',
        '        kes = random.randint(1, 8)',
        '        c = a[:kes] + b[kes:]',
        '        yeni.append(mutasyon(c))',
        '    nufus = yeni',
        'en_iyi = max(nufus, key=uygun)',
        'print(uygun(en_iyi))',
        'print([ileri(en_iyi, a, b)',
        '       for a, b in X])',
      ],
      isaret: {
        ag: [6, 7, 8, 9],
        nufus: [10, 11, 12, 13, 22, 23, 24, 25],
        cocuk: [14, 15, 16, 17, 18, 19, 20, 29, 30, 31, 32],
        nesil: [26, 27, 33],
        cozdu: [34, 35, 36, 37],
        kaybetti: [34, 35, 36, 37],
        cozemedi: [34, 35, 36, 37],
        karsilastir: [10, 11, 12, 13],
      },
    },
    kutuphane: {
      kutuphane: 'PyGAD',
      satirlar: [
        'import numpy as np',
        'import pygad',
        '# ileri(w, a, b): 2-2-1 ağın çıktısı',
        'X = [(0, 0), (0, 1), (1, 0), (1, 1)]',
        'T = np.array([0, 1, 1, 0])',
        '',
        'def uygun(ga, w, i):',
        '    y = np.array([ileri(w, a, b)',
        '                  for a, b in X])',
        '    return 1 - np.mean((y - T) ** 2)',
        '',
        'ga = pygad.GA(',
        '  num_generations=100,',
        '  num_parents_mating=20,',
        '  sol_per_pop=20, num_genes=9,',
        '  init_range_low=-1,',
        '  init_range_high=1,',
        '  fitness_func=uygun,',
        "  parent_selection_type='tournament',",
        '  K_tournament=2, keep_elitism=1,',
        "  crossover_type='single_point',",
        '  # Mutasyon normal değil, düzgün',
        '  # dağılımdan bir sayı ekler.',
        '  mutation_probability={oran},',
        '  random_mutation_min_val=-{sapma},',
        '  random_mutation_max_val={sapma},',
        '  random_seed={tohum:t})',
        'ga.run()',
        'print(ga.best_solution())',
      ],
      isaret: {
        ag: [3],
        nufus: [12, 15, 16, 17],
        cocuk: [19, 20, 21, 22, 23, 24, 25, 26],
        nesil: [13, 28],
        cozdu: [29],
        kaybetti: [29],
        cozemedi: [29],
        karsilastir: [7, 8, 9, 10],
      },
    },
  },
});
