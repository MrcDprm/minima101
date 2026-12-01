import type { StatePatch } from '@root101/cekirdek';
import { agirlikAleti, dugumAleti } from './alet-turleri.ts';
import type { Alet, Girdi } from './konu.ts';
import { sigmoid } from './sinir.ts';

// İleri yayılım ve geri yayılım konularının ortak ağı: iki girdi, iki sigmoid gizli nöron, bir sigmoid çıktı.
// Kayıp kare hatadır: L = ½ (ŷ − t)². Ağırlık adları gizli katman konusundaki gibidir: w₂₁, x₂'den h₁'e.
export const AG_YER = {
  x1: { x: 80, y: 100 },
  x2: { x: 80, y: 236 },
  h1: { x: 280, y: 84 },
  h2: { x: 280, y: 252 },
  y: { x: 470, y: 168 },
} as const;

// Çapraz giden iki çizginin ağırlık kutuları ortada üst üste binmesin diye girdi tarafına yakın durur.
export const AG_ORAN: Readonly<Record<string, number>> = { w21: 0.3, w12: 0.3 };

export const AG_KENAR = [
  ['w11', 'x1', 'h1'],
  ['w21', 'x2', 'h1'],
  ['w12', 'x1', 'h2'],
  ['w22', 'x2', 'h2'],
  ['v1', 'h1', 'y'],
  ['v2', 'h2', 'y'],
] as const;

const P = (id: string, varsayilan: number): Girdi => ({ id, min: -2, max: 2, adim: 0.1, varsayilan });
export const AG_GIRDI: readonly Girdi[] = [
  { id: 'x1', min: -2, max: 2, adim: 0.5, varsayilan: 1 },
  { id: 'x2', min: -2, max: 2, adim: 0.5, varsayilan: 0.5 },
  P('w11', 0.8),
  P('w21', -0.4),
  P('b1', 0.1),
  P('w12', 0.3),
  P('w22', 0.9),
  P('b2', -0.2),
  P('v1', 1.2),
  P('v2', -0.7),
  P('c', 0.2),
  { id: 't', min: 0, max: 1, adim: 0.1, varsayilan: 0 },
];

export const AG_ALETLER: readonly Alet[] = [
  dugumAleti('x1', 'x1', AG_YER.x1),
  dugumAleti('x2', 'x2', AG_YER.x2),
  ...AG_KENAR.map(([id, a, b]) => agirlikAleti(id, id, AG_YER[a], AG_YER[b], AG_ORAN[id])),
];

export const AGIRLIK_ADLARI = ['w11', 'w21', 'b1', 'w12', 'w22', 'b2', 'v1', 'v2', 'c'] as const;
export type AgAgirlik = Record<(typeof AGIRLIK_ADLARI)[number], number>;

const varsayilan = (id: string) => AG_GIRDI.find((g) => g.id === id)?.varsayilan ?? 0;
export const agirliklar = (g: Readonly<Record<string, number>>): AgAgirlik =>
  Object.fromEntries(AGIRLIK_ADLARI.map((id) => [id, g[id] ?? varsayilan(id)])) as AgAgirlik;

export function ileri(w: AgAgirlik, x1: number, x2: number) {
  const z1 = w.w11 * x1 + w.w21 * x2 + w.b1;
  const z2 = w.w12 * x1 + w.w22 * x2 + w.b2;
  const h1 = sigmoid(z1);
  const h2 = sigmoid(z2);
  const zy = w.v1 * h1 + w.v2 * h2 + w.c;
  return { z1, z2, h1, h2, zy, y: sigmoid(zy) };
}

// Geri yayılım: çıktının hatası δ = (ŷ − t) · ŷ(1 − ŷ); gizli nöronun hatası δᵢ = δ · vᵢ · hᵢ(1 − hᵢ).
// Bir ağırlığın gradyanı, girdiği nöronun hatası çarpı o ağırlığın taşıdığı değerdir.
export function geri(w: AgAgirlik, x1: number, x2: number, t: number) {
  const f = ileri(w, x1, x2);
  const kayip = 0.5 * (f.y - t) ** 2;
  const dy = (f.y - t) * f.y * (1 - f.y);
  const d1 = dy * w.v1 * f.h1 * (1 - f.h1);
  const d2 = dy * w.v2 * f.h2 * (1 - f.h2);
  const gradyan: AgAgirlik = { w11: d1 * x1, w21: d1 * x2, b1: d1, w12: d2 * x1, w22: d2 * x2, b2: d2, v1: dy * f.h1, v2: dy * f.h2, c: dy };
  return { ...f, kayip, dy, d1, d2, gradyan };
}

// Ağın düğümleri ve kenarları. Etiket adları konunun metnindeki etiketlerdir.
export function agDugum(ad: keyof typeof AG_YER, deger: number, etiket: string, yer: string, ek: Record<string, number | string> = {}): StatePatch {
  return { [`dugum-${ad}`]: { ...AG_YER[ad], deger, ad: etiket, yer, ...ek } };
}

export function agKenar(id: string, w: number, ek: Record<string, number | string> = {}): StatePatch {
  const k = AG_KENAR.find((x) => x[0] === id);
  if (!k) return {};
  return { [`kenar-${id}`]: { a: k[1], b: k[2], w, etkin: 1, ...(AG_ORAN[id] ? { oran: AG_ORAN[id] } : {}), ...ek } };
}
