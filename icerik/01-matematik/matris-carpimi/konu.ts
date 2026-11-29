import type { StatePatch, Step } from '@root101/cekirdek';
import { konuTanimla, type Uretim } from '@/lib/konu.ts';

// A'nın ikinci satırı ve B sabit; A'nın birinci satırı kendin dene bölümünden değişir.
export const A2 = [4, 0, 2] as const;
export const B = [
  [1, 2],
  [0, 1],
  [3, -2],
] as const;

export function carp(a1: readonly number[]): number[][] {
  const A = [a1, A2];
  return A.map((satir) => [0, 1].map((j) => satir.reduce((t, a, k) => t + a * (B[k]?.[j] ?? 0), 0)));
}

// Negatif sayılar ifadede ayraç içinde yazılır: 2 · (−1).
const yaz = (n: number) => (n < 0 ? `(−${-n})` : `${n}`);

const matris = (ad: string, degerler: readonly (readonly number[])[], x: number, y: number, gorunur = true) => {
  const e: Record<string, number | string> = { ad, satir: degerler.length, sutun: degerler[0]?.length ?? 0, x, y };
  degerler.forEach((satir, i) =>
    satir.forEach((v, j) => {
      e[`v${i}${j}`] = v;
      e[`g${i}${j}`] = gorunur ? 1 : 0;
    }),
  );
  return e;
};

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const a1 = [girdi['a11'] ?? 2, girdi['a12'] ?? -1, girdi['a13'] ?? 3];
  const A = [a1, [...A2]];
  const C = carp(a1);
  const baslangic: StatePatch = {
    'matris-A': matris('A', A, 26, 120),
    'matris-B': matris('B', B, 232, 92),
    'matris-C': matris('C', C, 392, 120, false),
    'isaret-carpi': { metin: '×', x: 210, y: 172 },
    'isaret-esit': { metin: '=', x: 370, y: 172 },
  };
  const steps: Step[] = [
    { id: 'matrisler', duration: 500, patch: baslangic },
    { id: 'boyut', duration: 500 },
  ];
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 2; j++) {
      const satir = A[i] ?? [];
      const ifade = `${satir.map((a, k) => `${yaz(a)} · ${yaz(B[k]?.[j] ?? 0)}`).join(' + ')} = ${yaz(C[i]?.[j] ?? 0)}`;
      steps.push({
        id: `hucre@${i}${j}`,
        duration: 900,
        patch: {
          'vurgu-satir': { matris: 'A', tip: 'satir', i },
          'vurgu-sutun': { matris: 'B', tip: 'sutun', j },
          'vurgu-hucre': { matris: 'C', tip: 'hucre', i, j },
          'matris-C': { [`g${i}${j}`]: 1 },
          toplam: { metin: ifade, x: 26, y: 304 },
          deger: { i: i + 1, j: j + 1, sonuc: C[i]?.[j] ?? 0 },
          hesap: { ifade },
        },
      });
    }
  }
  steps.push({ id: 'ozet', duration: 600, patch: { 'vurgu-satir': null, 'vurgu-sutun': null, 'vurgu-hucre': null, toplam: null } });
  return { timeline: { initial: { deger: { i: 1, j: 1, sonuc: C[0]?.[0] ?? 0 }, hesap: { ifade: '' } }, steps } };
}

export default konuTanimla({
  unite: 'matematik',
  slug: 'matris-carpimi',
  sira: 4,
  sahne: { tur: 'tezgah' },
  onKosul: ['matematik/nokta-carpim'],
  ilgili: ['matematik/matris-donusumu', 'sinir-agi/ileri-yayilim'],
  girdiler: [
    { id: 'a11', min: -3, max: 5, adim: 1, varsayilan: 2 },
    { id: 'a12', min: -3, max: 5, adim: 1, varsayilan: -1 },
    { id: 'a13', min: -3, max: 5, adim: 1, varsayilan: 3 },
  ],
  uret,
  defter: { hesapla: (g) => carp([g['a11'] ?? 2, g['a12'] ?? -1, g['a13'] ?? 3]).flat() },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'A = [[{a11}, {a12}, {a13}],',
        '     [4.0, 0.0, 2.0]]',
        'B = [[1.0, 2.0],',
        '     [0.0, 1.0],',
        '     [3.0, -2.0]]',
        'C = [[sum(A[i][k] * B[k][j]',
        '          for k in range(3))',
        '      for j in range(2)]',
        '     for i in range(2)]',
        'print(C)',
      ],
      isaret: { matrisler: [1, 2, 3, 4, 5], boyut: [7, 8, 9], hucre: [6, 7], ozet: [10] },
    },
    kutuphane: {
      kutuphane: 'NumPy',
      satirlar: [
        'import numpy as np',
        '',
        'A = np.array([[{a11}, {a12}, {a13}],',
        '              [4.0, 0.0, 2.0]])',
        'B = np.array([[1.0, 2.0],',
        '              [0.0, 1.0],',
        '              [3.0, -2.0]])',
        'print(A.shape, B.shape)',
        'print(A @ B)',
      ],
      isaret: { matrisler: [3, 4, 5, 6, 7], boyut: [8], hucre: [9], ozet: [9] },
    },
  },
});
