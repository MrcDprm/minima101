import type { StatePatch, Step } from '@root101/cekirdek';
import { konuTanimla, type Uretim } from '@/lib/konu.ts';
import { ayniTurMu, enKisaTur, KARINCA, karincaKolonisi, SEHIR_SAYISI, SEHIRLER, secimAgirliklari, sehirDugumleri, turKenarlari } from '@/lib/gezgin.ts';

// Sahnede durulan turlar; ilk tur ayrıntılı anlatılır.
export const ANLAR = [2, 5, 10, 20] as const;

// Feromon izleri: her il çifti arasında pirinç renkli bir kenar. Kalınlık ve koyuluk, feromonun bu denemedeki en
// yüksek feromona oranı; böylece başlangıçtaki eşit izler orta kalınlıkta, terk edilen izler incelerek görünür.
function feromonKenarlari(feromon: readonly (readonly number[])[], enYuksek: number, soluk = false): StatePatch {
  const patch: Record<string, Record<string, number | string>> = {};
  for (let a = 0; a < SEHIR_SAYISI; a++) {
    for (let b = a + 1; b < SEHIR_SAYISI; b++) {
      const oran = (feromon[a]?.[b] ?? 0) / enYuksek;
      patch[`kenar-f-${a}-${b}`] = {
        a: SEHIRLER[a]?.id ?? '',
        b: SEHIRLER[b]?.id ?? '',
        w: 2.86 * oran,
        renk: 'pirinc',
        kutu: 0,
        etkin: 1,
        opacity: (soluk ? 0.4 : 1) * (0.15 + 0.85 * oran),
      };
    }
  }
  return patch;
}

const turYok = (): StatePatch => Object.fromEntries(Array.from({ length: SEHIR_SAYISI }, (_, k) => [`kenar-t${k}`, null]));
const olasilikYok = (): StatePatch => Object.fromEntries(Array.from({ length: SEHIR_SAYISI }, (_, j) => [`kenar-p${j}`, null]));

export function hesapla(g: Readonly<Record<string, number>>) {
  const beta = g['beta'] ?? 2;
  const rho = g['rho'] ?? 0.5;
  const tohum = Math.round(g['tohum'] ?? 1);
  return { beta, rho, tohum, ...karincaKolonisi(beta, rho, tohum), enKisa: enKisaTur() };
}

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const h = hesapla(girdi);
  const bas = Array.from({ length: SEHIR_SAYISI }, () => new Array<number>(SEHIR_SAYISI).fill(h.baslangic));
  const enYuksek = Math.max(h.baslangic, ...h.turlar.flatMap((t) => t.feromon.flat()));
  const tur = (n: number) => h.turlar[n - 1] ?? h.turlar[0];
  const ilk = tur(1);
  const son = tur(KARINCA.tur);
  if (!ilk || !son) throw new Error('karınca kolonisi en az bir tur sürmeli');

  // İlk karıncanın ilk seçimi: İstanbul'dan diğer illere gitme olasılıkları, kenar kalınlığıyla.
  const agirlik = secimAgirliklari(0, new Set([0]), bas, h.beta);
  const toplam = agirlik.reduce((a, b) => a + b, 0);
  const olasilik = agirlik.map((w) => w / toplam);
  const adaylar = olasilik.slice(1);
  const pEnBuyuk = Math.max(...adaylar);
  const olasilikKenarlari: StatePatch = Object.fromEntries(
    olasilik.map((p, j) => [
      `kenar-p${j}`,
      j === 0 ? null : { a: SEHIRLER[0]?.id ?? '', b: SEHIRLER[j]?.id ?? '', w: 2.86 * (p / pEnBuyuk), renk: 'rota', kutu: 0, etkin: 1 },
    ]),
  );
  const ilkTur = ilk.turlar[0] ?? [];
  const bulundugu = h.turlar.findIndex((t) => t.enIyiUzunluk === son.enIyiUzunluk) + 1;
  const ortalama = (t: { uzunluklar: readonly number[] }) => t.uzunluklar.reduce((a, b) => a + b, 0) / t.uzunluklar.length;

  const steps: Step[] = [
    { id: 'feromon', duration: 600 },
    {
      // β sıfırken uzaklık hesaba girmez ve ilk turda feromon her yerde aynı: bütün iller eşit olası.
      id: h.beta === 0 ? 'esit' : 'olasilik',
      duration: 1000,
      patch: {
        ...feromonKenarlari(bas, enYuksek, true),
        ...olasilikKenarlari,
        'dugum-ist': { vurgu: 1 },
        deger: { pEnBuyuk, pEnKucuk: Math.min(...adaylar) },
      },
    },
    {
      id: 'karinca',
      duration: 1000,
      patch: { ...olasilikYok(), ...turKenarlari(ilkTur), 'dugum-ist': { vurgu: 0 }, deger: { uzunluk: ilk.uzunluklar[0] ?? 0 } },
    },
    {
      id: 'biriktir',
      duration: 1000,
      patch: {
        ...turYok(),
        ...feromonKenarlari(ilk.feromon, enYuksek),
        deger: { enKisaKarinca: Math.min(...ilk.uzunluklar), enUzunKarinca: Math.max(...ilk.uzunluklar), ortalama: ortalama(ilk) },
      },
    },
  ];
  ANLAR.forEach((n, i) => {
    const t = tur(n) ?? ilk;
    steps.push({
      id: `tur@${i + 1}`,
      duration: 1000,
      patch: { ...feromonKenarlari(t.feromon, enYuksek), ...turKenarlari(t.enIyi), deger: { tur: n, enIyi: t.enIyiUzunluk, ortalama: ortalama(t) } },
    });
  });
  steps.push({
    id: ayniTurMu(son.enIyi, h.enKisa.tur) ? 'eniyi' : 'yakin',
    duration: 700,
    patch: { deger: { enIyi: son.enIyiUzunluk, fark: son.enIyiUzunluk - h.enKisa.uzunluk, bulundugu, tur: KARINCA.tur } },
  });

  const uyari = h.beta === 0 ? 'kor' : h.rho >= 0.8 ? 'unutkan' : undefined;
  return {
    timeline: {
      initial: {
        ...feromonKenarlari(bas, enYuksek),
        ...sehirDugumleri(),
        // Başlangıç feromonu çok küçük bir sayı; kod panelindeki değer listesinde 0,00 görünmesin diye yalnızca hesapta.
        hesap: { beta: h.beta, rho: h.rho, tau0: h.baslangic, enKisa: h.enKisa.uzunluk },
      },
      steps,
    },
    ...(uyari ? { uyari } : {}),
  };
}

export default konuTanimla({
  unite: 'optimizasyon',
  slug: 'karinca-kolonisi',
  sira: 9,
  sahne: { tur: 'ag' },
  onKosul: ['optimizasyon/gezgin-satici', 'optimizasyon/secim'],
  ilgili: ['optimizasyon/parcacik-surusu', 'optimizasyon/ari-kolonisi', 'optimizasyon/tavlama'],
  girdiler: [
    { id: 'beta', min: 0, max: 5, adim: 0.5, varsayilan: 2 },
    { id: 'rho', min: 0.1, max: 0.9, adim: 0.1, varsayilan: 0.5 },
    { id: 'tohum', min: 1, max: 99, adim: 1, varsayilan: 1 },
  ],
  uret,
  defter: {
    hesapla: (g) => {
      const h = hesapla(g);
      const son = h.turlar[h.turlar.length - 1];
      return [
        h.baslangic,
        ...(h.turlar[0]?.turlar[0] ?? []),
        ...h.turlar.map((t) => Math.min(...t.uzunluklar)),
        ...h.turlar.map((t) => t.enIyiUzunluk),
        ...(son?.enIyi ?? []),
        son?.feromon[0]?.[1] ?? 0,
      ];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'import random',
        '# d(a, b): iki il arası uzaklık, km',
        '# L(t): turun uzunluğu, km',
        '',
        'random.seed({tohum:t})',
        'a, b, rho = 1, {beta}, {rho}',
        '# 3638: en yakın komşu turu, km',
        'tau = [[10 / 3638] * 10',
        '       for _ in range(10)]',
        'en_iyi = list(range(10))',
        'for tur in range(20):',
        '    turlar = []',
        '    for k in range(10):',
        '        t = [k]',
        '        while len(t) < 10:',
        '            i = t[-1]',
        '            js = [j for j in range(10)',
        '                  if j not in t]',
        '            w = [tau[i][j] ** a',
        '                 * (1 / d(i, j)) ** b',
        '                 for j in js]',
        '            t += random.choices(js, w)',
        '        turlar.append(t)',
        '    for satir in tau:',
        '        for j in range(10):',
        '            satir[j] *= 1 - rho',
        '    for t in turlar:',
        '        for i in range(10):',
        '            x, y = t[i - 1], t[i]',
        '            tau[x][y] += 1 / L(t)',
        '            tau[y][x] += 1 / L(t)',
        '    en_iyi = min(turlar + [en_iyi],',
        '                 key=L)',
        'print(en_iyi, L(en_iyi))',
      ],
      isaret: {
        feromon: [7, 8, 9],
        olasilik: [17, 18, 19, 20, 21, 22],
        esit: [17, 18, 19, 20, 21, 22],
        karinca: [13, 14, 15, 22, 23],
        biriktir: [24, 25, 26, 27, 28, 29, 30, 31],
        tur: [11, 32, 33],
        eniyi: [34],
        yakin: [34],
      },
    },
    kutuphane: {
      kutuphane: 'scikit-opt',
      satirlar: [
        'import numpy as np',
        'from sko.ACA import ACA_TSP',
        '# D: 10 x 10 uzaklık matrisi, km',
        '',
        'def L(t):',
        '    return sum(D[t[i - 1], t[i]]',
        '               for i in range(10))',
        '',
        'np.random.seed({tohum:t})',
        'aca = ACA_TSP(',
        '    func=L, n_dim=10, size_pop=10,',
        '    max_iter=20, distance_matrix=D,',
        '    alpha=1, beta={beta}, rho={rho})',
        'en_iyi, uzunluk = aca.run()',
        'print(en_iyi, uzunluk)',
      ],
      isaret: { feromon: [10, 13], olasilik: [13], esit: [13], karinca: [11], biriktir: [13], tur: [12, 14], eniyi: [15], yakin: [15] },
    },
  },
});
