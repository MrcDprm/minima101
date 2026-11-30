import type { Step } from '@root101/cekirdek';
import { konuTanimla, esitMi, type Alet, type Uretim } from '@/lib/konu.ts';

export const A = [4, 1.5] as const;
const A_YON = Math.atan2(A[1], A[0]);
const A_BOY = Math.hypot(A[0], A[1]);

// b, a ile aci derecelik açı yapan ve boyu verilen vektördür.
export function hesapla(aci: number, boy: number) {
  const yon = A_YON + (aci * Math.PI) / 180;
  const bx = boy * Math.cos(yon);
  const by = boy * Math.sin(yon);
  const ab = A[0] * bx + A[1] * by;
  return { bx, by, ab, golge: ab / A_BOY, yon };
}

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const aci = girdi['aci'] ?? 50;
  const boy = girdi['boy'] ?? 3;
  const h = hesapla(aci, boy);
  const [ax, ay] = A;
  const ayak = { x: (h.golge * ax) / A_BOY, y: (h.golge * ay) / A_BOY };
  const deger = { aci, boy, ab: h.ab, golge: h.golge };
  const hesap = { ax, ay, bx: h.bx, by: h.by, aBoy: A_BOY };
  const steps: Step[] = [
    { id: 'a', duration: 700, patch: { 'ok-a': { x0: 0, y0: 0, x: ax, y: ay, renk: 'murekkep', etiket: 'a' } } },
    { id: 'b', patch: { 'ok-b': { x0: 0, y0: 0, x: h.bx, y: h.by, renk: 'gol', etiket: 'b' } } },
    // Açı etiketi gölgenin düştüğü yarının karşısına yazılır, gölge etiketine binmesin.
    { id: 'aci', patch: { 'yay-t': { x: 0, y: 0, r: 46, a0: A_YON, a1: h.yon, etiket: 'aci', ters: aci < 90 ? 1 : 0 } } },
    {
      id: 'golge',
      duration: 1100,
      patch: {
        'kesik-d': { x0: h.bx, y0: h.by, x: ayak.x, y: ayak.y },
        'nokta-g': { x: ayak.x, y: ayak.y, renk: 'pirinc', etiket: 'golge', yer: 'alt' },
      },
    },
    { id: 'carpim', patch: { 'ok-g': { x0: 0, y0: 0, x: ayak.x, y: ayak.y, renk: 'pirinc' } } },
    { id: 'isaret', duration: 500 },
  ];
  const uyari = Math.abs(aci - 90) < 1e-9 ? 'dik' : aci > 90 ? 'negatif' : undefined;
  return { timeline: { initial: { deger, hesap }, steps }, ...(uyari ? { uyari } : {}) };
}

// b'nin ucu tutulur: bırakılan noktanın a ile yaptığı açı ve başlangıca uzaklığı yeni açı ve boy olur.
const bAleti: Alet = {
  id: 'b',
  girdiler: ['aci', 'boy'],
  yon: 'xy',
  yer: (g, frame) => {
    const e = frame['ok-b'];
    const h = hesapla(g['aci'] ?? 0, g['boy'] ?? 1);
    if (!e || typeof e['x'] !== 'number' || typeof e['y'] !== 'number') return null;
    return esitMi(e['x'], h.bx) && esitMi(e['y'], h.by) ? { x: e['x'], y: e['y'] } : null;
  },
  tasi: (p) => {
    let fark = ((Math.atan2(p.y, p.x) - A_YON) * 180) / Math.PI;
    fark = ((fark + 540) % 360) - 180;
    return { aci: Math.abs(fark), boy: Math.hypot(p.x, p.y) };
  },
};

export default konuTanimla({
  unite: 'matematik',
  slug: 'nokta-carpim',
  sira: 3,
  sahne: { tur: 'duzlem', duzlem: { xMin: -4.5, xMax: 6.5, yMin: -2.2 } },
  onKosul: ['matematik/vektor', 'matematik/vektor-toplama'],
  ilgili: ['matematik/matris-carpimi', 'sinir-agi/noron', 'diziler/self-attention'],
  girdiler: [
    { id: 'aci', min: 0, max: 180, adim: 5, varsayilan: 50 },
    { id: 'boy', min: 1, max: 3.5, adim: 0.5, varsayilan: 3 },
  ],
  aletler: [bAleti],
  uret,
  defter: {
    hesapla: (g) => {
      const h = hesapla(g['aci'] ?? 50, g['boy'] ?? 3);
      return [h.ab, h.golge];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'import math',
        '',
        'a = [4.0, 1.5]',
        'aci = math.radians({aci})',
        'yon = math.atan2(a[1], a[0]) + aci',
        'bx = {boy} * math.cos(yon)',
        'by = {boy} * math.sin(yon)',
        'carpim = a[0] * bx + a[1] * by',
        'a_boy = math.hypot(a[0], a[1])',
        'golge = carpim / a_boy',
        'print(carpim, golge)',
      ],
      isaret: { a: [3], b: [5, 6, 7], aci: [4], golge: [9, 10], carpim: [8], isaret: [11] },
    },
    kutuphane: {
      kutuphane: 'NumPy',
      satirlar: [
        'import numpy as np',
        '',
        'a = np.array([4.0, 1.5])',
        't0 = np.arctan2(a[1], a[0])',
        't = t0 + np.radians({aci})',
        'yon = np.array([np.cos(t), np.sin(t)])',
        'b = {boy} * yon',
        'print(a @ b)',
        'print(a @ b / np.linalg.norm(a))',
      ],
      isaret: { a: [3], b: [4, 5, 6, 7], aci: [5], golge: [9], carpim: [8], isaret: [8, 9] },
    },
  },
});
