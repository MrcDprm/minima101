import type { Step } from '@root101/cekirdek';
import { konuTanimla, okAleti, type Uretim } from '@/lib/konu.ts';

// Bir sabahın iki ölçümü bir vektör olur: x sıcaklık, y yağış.
export const uzunluk = (x: number, y: number): number => Math.hypot(x, y);

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const x = girdi['x'] ?? 6;
  const y = girdi['y'] ?? 3;
  const deger = { x, y, uzunluk: uzunluk(x, y) };
  const steps: Step[] = [
    { id: 'satir', duration: 400 },
    { id: 'nokta', patch: { 'nokta-v': { x, y, renk: 'rota', etiket: 'nokta' } } },
    { id: 'yatay', patch: { 'kesik-x': { x0: 0, y0: 0, x, y: 0 } } },
    { id: 'dikey', patch: { 'kesik-y': { x0: x, y0: 0, x, y } } },
    { id: 'ok', duration: 1000, patch: { 'nokta-v': null, 'ok-v': { x0: 0, y0: 0, x, y, renk: 'rota', etiket: 'v' } } },
    { id: 'uzunluk', patch: { 'ok-v': { etiket: 'uzunluk' }, 'kesik-x': null, 'kesik-y': null } },
    { id: 'liste', duration: 500 },
  ];
  return {
    timeline: { initial: { deger }, steps },
    ...(x === 0 && y === 0 ? { uyari: 'sifir' } : {}),
  };
}

export default konuTanimla({
  unite: 'matematik',
  slug: 'vektor',
  sira: 1,
  sahne: { tur: 'duzlem', duzlem: { xMin: -2, xMax: 9, yMin: -1.5 } },
  onKosul: [],
  ilgili: ['matematik/vektor-toplama', 'matematik/nokta-carpim', 'ornekten-ogrenmek/veri'],
  girdiler: [
    { id: 'x', min: 0, max: 8, adim: 0.5, varsayilan: 6 },
    { id: 'y', min: -1, max: 4.5, adim: 0.5, varsayilan: 3 },
  ],
  // Vektörün ucu: önce nokta, sonra ok olarak çizilir; tutulup düzlemde gezdirilir.
  aletler: [okAleti('v', ['nokta-v', 'ok-v'], 'x', 'y')],
  uret,
  defter: { hesapla: (g) => uzunluk(g['x'] ?? 6, g['y'] ?? 3) },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'v = [{x}, {y}]',
        'sicaklik = v[0]',
        'yagis = v[1]',
        'kare = v[0] ** 2 + v[1] ** 2',
        'uzunluk = kare ** 0.5',
        'print(v, uzunluk)',
      ],
      isaret: { satir: [1], nokta: [1], yatay: [2], dikey: [3], ok: [1], uzunluk: [4, 5], liste: [1, 6] },
    },
    kutuphane: {
      kutuphane: 'NumPy',
      satirlar: ['import numpy as np', '', 'v = np.array([{x}, {y}])', 'print(v[0], v[1])', 'print(np.linalg.norm(v))'],
      isaret: { satir: [3], nokta: [3], yatay: [4], dikey: [4], ok: [3], uzunluk: [5], liste: [3, 4, 5] },
    },
  },
});
