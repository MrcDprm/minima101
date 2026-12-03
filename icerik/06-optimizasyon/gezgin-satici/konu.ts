import type { Step } from '@root101/cekirdek';
import { konuTanimla, type Uretim } from '@/lib/konu.ts';
import { ayniTurMu, enKisaTur, enYakinKomsu, ikiOpt, SEHIR_SAYISI, sehirDugumleri, turKenarlari, turUzunlugu, uzaklik } from '@/lib/gezgin.ts';

// Yolun uzunluğu: dönüş kenarı olmadan, yalnızca ardışık şehirler.
const yolUzunlugu = (yol: readonly number[]) => yol.slice(1).reduce((t, s, i) => t + uzaklik(yol[i] ?? 0, s), 0);

// Farklı tur sayısı: ilk şehir sabit, kalanların sıralaması, iki yön aynı tur. 10 şehirde 9! / 2.
const turSayisi = (n: number) => Array.from({ length: n - 1 }, (_, i) => i + 1).reduce((a, b) => a * b, 1) / 2;

export function hesapla(g: Readonly<Record<string, number>>) {
  const bas = Math.min(SEHIR_SAYISI, Math.max(1, Math.round(g['bas'] ?? 6))) - 1;
  const komsu = enYakinKomsu(bas);
  const adimlar = ikiOpt(komsu);
  const son = adimlar[adimlar.length - 1]?.tur ?? komsu;
  return { bas, komsu, adimlar, son, enKisa: enKisaTur() };
}

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const h = hesapla(girdi);
  const hesap = { nnUzunluk: turUzunlugu(h.komsu), optUzunluk: turUzunlugu(h.son), enKisa: h.enKisa.uzunluk };
  const yazi = { 'yazi-uzunluk': { x: 280, y: 26, etiket: 'uzunluk' } };
  const yol = (k: number) => {
    const parca = h.komsu.slice(0, k + 1);
    return { uzunluk: yolUzunlugu(parca), d: uzaklik(parca[k - 1] ?? 0, parca[k] ?? 0) };
  };
  const steps: Step[] = [
    { id: 'sehirler', duration: 600 },
    { id: 'kaba', duration: 600, patch: { deger: { turSayisi: turSayisi(SEHIR_SAYISI) } } },
    { id: 'komsu', duration: 900, patch: { ...turKenarlari(h.komsu.slice(0, 2), false), ...yazi, deger: yol(1) } },
    { id: 'tekrar', duration: 900, patch: { ...turKenarlari(h.komsu.slice(0, 3), false), deger: yol(2) } },
    { id: 'devam', duration: 1100, patch: { ...turKenarlari(h.komsu), deger: { uzunluk: hesap.nnUzunluk } } },
  ];
  h.adimlar.forEach((a, k) => {
    steps.push({
      id: k === 0 ? 'ikiopt' : `iyilestir@${k + 1}`,
      duration: 1000,
      // Ters çevrilen parçanın iki ucundaki yeni kenarlar: (i − 1, i) ve (j, j + 1) sıralarında.
      patch: { ...turKenarlari(a.tur, true, [a.i - 1, a.j]), deger: { uzunluk: turUzunlugu(a.tur), kazanc: a.kazanc, adim: k + 1 } },
    });
  });
  const enIyiMi = ayniTurMu(h.son, h.enKisa.tur);
  steps.push({
    id: enIyiMi ? 'eniyi' : 'yerel',
    duration: 700,
    patch: { ...turKenarlari(h.son), deger: { uzunluk: hesap.optUzunluk, fark: hesap.optUzunluk - h.enKisa.uzunluk, adimSayisi: h.adimlar.length } },
  });
  return { timeline: { initial: { ...sehirDugumleri(h.bas), deger: { uzunluk: 0 }, hesap }, steps } };
}

export default konuTanimla({
  unite: 'optimizasyon',
  slug: 'gezgin-satici',
  sira: 6,
  sahne: { tur: 'ag' },
  onKosul: ['optimizasyon/tepe-tirmanma'],
  ilgili: ['optimizasyon/karinca-kolonisi', 'arama/sezgisel', 'optimizasyon/tavlama'],
  girdiler: [{ id: 'bas', min: 1, max: SEHIR_SAYISI, adim: 1, varsayilan: 6 }],
  uret,
  defter: {
    hesapla: (g) => {
      const h = hesapla(g);
      return [
        ...h.komsu,
        turUzunlugu(h.komsu),
        ...h.adimlar.flatMap((a) => [a.i, a.j, a.kazanc]),
        turUzunlugu(h.son),
        ...h.enKisa.tur,
        h.enKisa.uzunluk,
      ];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'import math',
        'from itertools import permutations',
        '# S: 10 şehrin (x, y) konumu, km',
        '',
        'def d(a, b):',
        '    return math.dist(S[a], S[b])',
        'def L(t):',
        '    return sum(d(t[i - 1], t[i])',
        '               for i in range(10))',
        '',
        'en_kisa = min(([0, *p] for p in',
        '    permutations(range(1, 10))),',
        '    key=L)',
        '',
        'tur = [{bas:t} - 1]',
        'while len(tur) < 10:',
        '    kalan = [j for j in range(10)',
        '             if j not in tur]',
        '    tur.append(min(kalan,',
        '        key=lambda j: d(tur[-1], j)))',
        'print(tur, L(tur))',
        '',
        'def ters(t, i, j):',
        '    orta = t[i:j + 1][::-1]',
        '    return t[:i] + orta + t[j + 1:]',
        'while True:',
        '    adaylar = [ters(tur, i, j)',
        '        for i in range(1, 9)',
        '        for j in range(i + 1, 10)]',
        '    yeni = min(adaylar, key=L)',
        '    if L(yeni) > L(tur) - 1e-9:',
        '        break',
        '    tur = yeni',
        'print(tur, L(tur))',
        'print(L(tur) - L(en_kisa))',
      ],
      isaret: {
        sehirler: [3],
        kaba: [2, 11, 12, 13],
        komsu: [15, 17, 18, 19, 20],
        tekrar: [16, 17, 18, 19, 20],
        devam: [16, 21],
        ikiopt: [23, 24, 25, 27, 28, 29, 30],
        iyilestir: [26, 30, 31, 33],
        eniyi: [34, 35],
        yerel: [31, 32, 34, 35],
      },
    },
    kutuphane: {
      kutuphane: 'python-tsp',
      satirlar: [
        'from python_tsp.heuristics import (',
        '    solve_tsp_local_search)',
        'from python_tsp.exact import (',
        '    solve_tsp_dynamic_programming)',
        '# D: 10 x 10 uzaklık matrisi, km',
        '',
        'tur, uzunluk = solve_tsp_local_search(',
        "    D, perturbation_scheme='two_opt')",
        'print(tur, uzunluk)',
        '',
        'en_kisa, L = (',
        '    solve_tsp_dynamic_programming(D))',
        'print(en_kisa, L)',
      ],
      isaret: { sehirler: [5], kaba: [11, 12], komsu: [7], tekrar: [7], devam: [7], ikiopt: [8], iyilestir: [8], eniyi: [9, 13], yerel: [9, 13] },
    },
  },
});
