import type { StatePatch, Step } from '@root101/cekirdek';
import { dilimBul, enBuyuguSec, ruletOlasiliklari, siraOlasiliklari, turnuvadaEnIyi, turnuvaSec } from '@/lib/genetik.ts';
import { konuTanimla, type Uretim } from '@/lib/konu.ts';
import { tohumluUretec } from '@/lib/rastgele.ts';

// Altı bireylik sabit bir nüfus. A açık ara en iyisi; rulette bu fark seçim olasılığına olduğu gibi yansır.
export const UYGUNLUK = [0.92, 0.55, 0.4, 0.25, 0.12, 0.06] as const;
export const ADLAR = ['A', 'B', 'C', 'D', 'E', 'F'] as const;
const n = UYGUNLUK.length;

// Seçimin bütün rastgele çekilişleri, şu sırayla: iki rulet dönüşü, bir sıralama dönüşü, sonra k turnuva adayı.
export function cekilisler(tohum: number, k: number) {
  const r = tohumluUretec(tohum);
  const rulet = [r.sayi(), r.sayi()];
  const sira = r.sayi();
  const turnuva = turnuvaSec(UYGUNLUK, k, r);
  return { rulet, sira, turnuva };
}

const cubuklar = (h: readonly number[], vurgu: (i: number) => number = () => 0): StatePatch =>
  Object.fromEntries(h.map((v, i) => [`cubuk-${i}`, { x: i, h: v, ust: v, etiket: ADLAR[i] ?? '', vurgu: vurgu(i) }]));

// Rulet şeridi: her bireyin dilimi olasılığı kadar geniş, uç uca dizili.
function dilimler(p: readonly number[], secilen = -1): StatePatch {
  let bas = 0;
  return Object.fromEntries(
    p.map((v, i) => {
      const dilim = { bas, son: bas + v, etiket: ADLAR[i] ?? '', vurgu: i === secilen ? 1 : 0 };
      bas += v;
      return [`dilim-${i}`, dilim];
    }),
  );
}

const eksen = (h: readonly number[]) => ({ xMin: 0, xMax: h.length - 1, yMax: Math.max(...h) * 1.25 });

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const tohum = Math.round(girdi['tohum'] ?? 8);
  const k = Math.round(girdi['k'] ?? 2);
  const pRulet = ruletOlasiliklari(UYGUNLUK);
  const pSira = siraOlasiliklari(UYGUNLUK);
  const c = cekilisler(tohum, k);
  const r1 = dilimBul(pRulet, c.rulet[0] ?? 0);
  const r2 = dilimBul(pRulet, c.rulet[1] ?? 0);
  const s1 = dilimBul(pSira, c.sira);
  const enIyi = enBuyuguSec(UYGUNLUK);
  const toplam = UYGUNLUK.reduce((a, b) => a + b, 0);
  const baski = [pRulet[enIyi] ?? 0, pSira[enIyi] ?? 0, turnuvadaEnIyi(n, k)];
  const ad = (i: number) => ADLAR[i] ?? '';
  const deger = {
    toplam,
    uA: UYGUNLUK[enIyi],
    pRulet: baski[0] ?? 0,
    pSira: baski[1] ?? 0,
    pTurnuva: baski[2] ?? 0,
    k,
    n,
    r1: c.rulet[0] ?? 0,
    r2: c.rulet[1] ?? 0,
    rs: c.sira,
    secilen1: ad(r1),
    secilen2: ad(r2),
    secilenS: ad(s1),
    adaylar: c.turnuva.adaylar.map(ad).join(', '),
    kazanan: ad(c.turnuva.kazanan),
  };
  const ibre = (oran: number) => ({ ibre: { oran } });
  const steps: Step[] = [
    { id: 'nufus', duration: 500 },
    { id: 'rulet', duration: 1000, patch: { grafik: eksen(pRulet), ...cubuklar(pRulet), ...dilimler(pRulet) } },
    { id: 'cevir', duration: 900, patch: { ...ibre(deger.r1), ...cubuklar(pRulet, (i) => (i === r1 ? 1 : 0)), ...dilimler(pRulet, r1) } },
    { id: 'tekrar', duration: 900, patch: { ...ibre(deger.r2), ...cubuklar(pRulet, (i) => (i === r2 ? 1 : 0)), ...dilimler(pRulet, r2) } },
    { id: 'siralama', duration: 1000, patch: { ibre: null, grafik: eksen(pSira), ...cubuklar(pSira), ...dilimler(pSira) } },
    { id: 'sira-cevir', duration: 900, patch: { ...ibre(deger.rs), ...cubuklar(pSira, (i) => (i === s1 ? 1 : 0)), ...dilimler(pSira, s1) } },
    {
      id: 'turnuva',
      duration: 1000,
      patch: {
        ibre: null,
        ...Object.fromEntries(Array.from({ length: n }, (_, i) => [`dilim-${i}`, null])),
        grafik: eksen(UYGUNLUK),
        ...cubuklar(UYGUNLUK, (i) => (i === c.turnuva.kazanan ? 1 : c.turnuva.adaylar.includes(i) ? 0.5 : 0)),
      },
    },
    {
      id: 'baski',
      duration: 1000,
      patch: {
        grafik: { xMin: 0, xMax: 2, yMax: 1.25 * Math.max(...baski), xEtiket: 'baskiEkseni' },
        ...Object.fromEntries(Array.from({ length: n - 3 }, (_, i) => [`cubuk-${i + 3}`, null])),
        ...Object.fromEntries(['rulet', 'siralama', 'turnuva'].map((e, i) => [`cubuk-${i}`, { x: i, h: baski[i] ?? 0, ust: baski[i] ?? 0, etiket: e, vurgu: 0 }])),
      },
    },
  ];
  return {
    timeline: { initial: { grafik: eksen(UYGUNLUK), ...cubuklar(UYGUNLUK), deger, hesap: deger }, steps },
    ...(k >= 4 ? { uyari: 'sert' } : {}),
  };
}

export default konuTanimla({
  unite: 'optimizasyon',
  slug: 'secim',
  sira: 5,
  sahne: { tur: 'grafik' },
  onKosul: ['optimizasyon/genetik-algoritma', 'matematik/olasilik'],
  ilgili: ['optimizasyon/gezgin-satici', 'optimizasyon/ga-ile-ag'],
  girdiler: [
    { id: 'tohum', min: 1, max: 99, adim: 1, varsayilan: 8 },
    { id: 'k', min: 2, max: 5, adim: 1, varsayilan: 2 },
  ],
  uret,
  defter: {
    hesapla: (g) => {
      const k = Math.round(g['k'] ?? 2);
      const c = cekilisler(Math.round(g['tohum'] ?? 8), k);
      const pRulet = ruletOlasiliklari(UYGUNLUK);
      const pSira = siraOlasiliklari(UYGUNLUK);
      return [
        ...pRulet,
        ...pSira,
        dilimBul(pRulet, c.rulet[0] ?? 0),
        dilimBul(pRulet, c.rulet[1] ?? 0),
        dilimBul(pSira, c.sira),
        ...c.turnuva.adaylar,
        c.turnuva.kazanan,
        turnuvadaEnIyi(n, k),
      ];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'import random',
        '',
        'U = [0.92, 0.55, 0.40,',
        '     0.25, 0.12, 0.06]',
        'random.seed({tohum:t})',
        '',
        'def rulet(p):',
        '    r, birikim = random.random(), 0',
        '    for i, pi in enumerate(p):',
        '        birikim += pi',
        '        if r < birikim:',
        '            return i',
        '    return len(p) - 1',
        '',
        'p_rulet = [u / sum(U) for u in U]',
        'print(rulet(p_rulet))',
        'sira = sorted(range(6),',
        '              key=lambda i: -U[i])',
        'p_sira = [0] * 6',
        'for s, i in enumerate(sira):',
        '    p_sira[i] = (6 - s) / 21',
        'print(rulet(p_sira))',
        'aday = random.choices(range(6),',
        '                      k={k:t})',
        'print(max(aday, key=lambda i: U[i]))',
      ],
      isaret: {
        nufus: [3, 4],
        rulet: [15],
        cevir: [7, 8, 9, 10, 11, 12, 16],
        tekrar: [16],
        siralama: [17, 18, 19, 20, 21],
        'sira-cevir': [22],
        turnuva: [23, 24, 25],
        baski: [15, 21, 25],
      },
    },
    kutuphane: {
      kutuphane: 'NumPy',
      satirlar: [
        'import numpy as np',
        '',
        'U = np.array([0.92, 0.55, 0.40,',
        '              0.25, 0.12, 0.06])',
        'rng = np.random.default_rng({tohum:t})',
        '',
        'p_rulet = U / U.sum()',
        'print(rng.choice(6, p=p_rulet))',
        'sira = np.argsort(np.argsort(-U))',
        'p_sira = (6 - sira) / 21',
        'print(rng.choice(6, p=p_sira))',
        'aday = rng.integers(0, 6, size={k:t})',
        'print(aday[np.argmax(U[aday])])',
      ],
      isaret: {
        nufus: [3, 4],
        rulet: [7],
        cevir: [8],
        tekrar: [8],
        siralama: [9, 10],
        'sira-cevir': [11],
        turnuva: [12, 13],
        baski: [7, 10, 13],
      },
    },
  },
});
