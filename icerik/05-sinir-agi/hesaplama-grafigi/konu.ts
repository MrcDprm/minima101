import type { StatePatch, Step } from '@root101/cekirdek';
import { dugumAleti } from '@/lib/alet-turleri.ts';
import { konuTanimla, type Uretim } from '@/lib/konu.ts';
import { sigmoid } from '@/lib/sinir.ts';

// Tek nöronun hesabı işlem düğümlerine bölünür: u = w · x, z = u + b, ŷ = σ(z), L = ½ (ŷ − t)².
// İleri geçişte düğümler değeri, geri geçişte kaybın o düğüme göre türevini gösterir. Kenardaki kutu, geri
// geçişte o adımın yerel türevidir; zincir kuralı gelen türevi bununla çarpar.
export const YER = {
  x: { x: 70, y: 70 },
  w: { x: 70, y: 200 },
  u: { x: 215, y: 135 },
  b: { x: 215, y: 275 },
  z: { x: 350, y: 135 },
  y: { x: 480, y: 135 },
  L: { x: 480, y: 275 },
} as const;
type Ad = keyof typeof YER;

const KENAR: readonly (readonly [Ad, Ad])[] = [
  ['x', 'u'],
  ['w', 'u'],
  ['u', 'z'],
  ['b', 'z'],
  ['z', 'y'],
  ['y', 'L'],
];

export function hesapla(g: Readonly<Record<string, number>>) {
  const [x, w, b, t] = [g['x'] ?? 1.5, g['w'] ?? 0.8, g['b'] ?? -0.4, g['t'] ?? 1];
  const u = w * x;
  const z = u + b;
  const y = sigmoid(z);
  const L = 0.5 * (y - t) ** 2;
  // Yerel türevler: dL/dŷ, dŷ/dz, dz/du = dz/db = 1, du/dw = x, du/dx = w.
  const gy = y - t;
  const sy = y * (1 - y);
  const gz = gy * sy;
  return { x, w, b, t, u, z, y, L, gy, sy, gz, gu: gz, gb: gz, gw: gz * x, gx: gz * w };
}

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const h = hesapla(girdi);
  const dugum = (ad: Ad, deger: number | null, etiket: string, yer: string): StatePatch => ({
    [`dugum-${ad}`]: { ...YER[ad], ...(deger === null ? {} : { deger }), ad: etiket, yer },
  });
  // Geri geçişte düğüm pirinç rengine döner ve içinde gradyanı gösterir.
  const geri = (ad: Ad, deger: number): StatePatch => ({ [`dugum-${ad}`]: { deger, ad: `g${ad}`, renk: 'pirinc' } });
  const yerel = (a: Ad, b: Ad, w: number, etiket: string): StatePatch => ({ [`kenar-${a}${b}`]: { w, kutu: 1, renk: 'pirinc', yazi: etiket, etkin: 1 } });
  const deger = { x: h.x, w: h.w, b: h.b, u: h.u, z: h.z, y: h.y, L: h.L };
  const hesap = { t: h.t, gy: h.gy, sy: h.sy, gz: h.gz, gu: h.gu, gb: h.gb, gw: h.gw, gx: h.gx };
  const steps: Step[] = [
    {
      id: 'graf',
      duration: 900,
      patch: {
        ...dugum('x', h.x, 'x', 'ust'),
        ...dugum('w', h.w, 'w', 'alt'),
        ...dugum('b', h.b, 'b', 'alt'),
        ...dugum('u', null, 'u', 'ust'),
        ...dugum('z', null, 'z', 'ust'),
        ...dugum('y', null, 'y', 'ust'),
        ...dugum('L', null, 'L', 'alt'),
        ...Object.fromEntries(KENAR.map(([a, b]) => [`kenar-${a}${b}`, { a, b, w: 1, kutu: 0, renk: 'murekkep', etkin: 1 }])),
      },
    },
    { id: 'carp', duration: 800, patch: { 'dugum-u': { deger: h.u, vurgu: 1 } } },
    { id: 'topla', duration: 800, patch: { 'dugum-u': { vurgu: 0 }, 'dugum-z': { deger: h.z, vurgu: 1 } } },
    { id: 'sigma', duration: 800, patch: { 'dugum-z': { vurgu: 0 }, 'dugum-y': { deger: h.y, vurgu: 1 } } },
    { id: 'kayip', duration: 800, patch: { 'dugum-y': { vurgu: 0 }, 'dugum-L': { deger: h.L, vurgu: 1 } } },
    { id: 'geri-bas', duration: 800, patch: geri('L', 1) },
    { id: 'geri-y', duration: 900, patch: { 'dugum-L': { vurgu: 0 }, ...yerel('y', 'L', h.gy, 'ly'), ...geri('y', h.gy) } },
    { id: 'geri-z', duration: 900, patch: { ...yerel('z', 'y', h.sy, 'lz'), ...geri('z', h.gz) } },
    { id: 'geri-ub', duration: 900, patch: { ...yerel('u', 'z', 1, 'bir'), ...yerel('b', 'z', 1, 'bir'), ...geri('u', h.gu), ...geri('b', h.gb) } },
    { id: 'geri-wx', duration: 900, patch: { ...yerel('w', 'u', h.x, 'lw'), ...yerel('x', 'u', h.w, 'lx'), ...geri('w', h.gw), ...geri('x', h.gx) } },
    { id: 'ozet', duration: 500 },
  ];
  return { timeline: { initial: { deger, hesap }, steps } };
}

export default konuTanimla({
  unite: 'sinir-agi',
  slug: 'hesaplama-grafigi',
  sira: 7,
  sahne: { tur: 'ag' },
  onKosul: ['matematik/zincir-kurali', 'sinir-agi/noron'],
  ilgili: ['sinir-agi/geri-yayilim', 'matematik/gradyan'],
  girdiler: [
    { id: 'x', min: -3, max: 3, adim: 0.5, varsayilan: 1.5 },
    { id: 'w', min: -2, max: 2, adim: 0.1, varsayilan: 0.8 },
    { id: 'b', min: -2, max: 2, adim: 0.1, varsayilan: -0.4 },
    { id: 't', min: 0, max: 1, adim: 0.1, varsayilan: 1 },
  ],
  aletler: [dugumAleti('x', 'x', YER.x, true), dugumAleti('w', 'w', YER.w, true), dugumAleti('b', 'b', YER.b, true)],
  uret,
  defter: {
    hesapla: (g) => {
      const h = hesapla(g);
      return [h.u, h.z, h.y, h.L, h.gy, h.gz, h.gw, h.gx, h.gb];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'import math',
        '',
        'x, w, b, t = {x}, {w}, {b}, {t}',
        'u = w * x',
        'z = u + b',
        'y = 1 / (1 + math.exp(-z))',
        'L = 0.5 * (y - t) ** 2',
        '',
        'gy = y - t',
        'gz = gy * y * (1 - y)',
        'gu, gb = gz, gz',
        'gw, gx = gu * x, gu * w',
        'print(gw, gx, gb)',
      ],
      isaret: {
        graf: [3],
        carp: [4],
        topla: [5],
        sigma: [6],
        kayip: [7],
        'geri-bas': [7],
        'geri-y': [9],
        'geri-z': [10],
        'geri-ub': [11],
        'geri-wx': [12, 13],
        ozet: [9, 10, 11, 12],
      },
    },
    kutuphane: {
      kutuphane: 'PyTorch',
      satirlar: [
        'import torch',
        '',
        'v = torch.tensor([{x}, {w}, {b}],',
        '                 requires_grad=True)',
        'x, w, b = v',
        'L = 0.5 * (torch.sigmoid(w * x + b)',
        '           - {t}) ** 2',
        'L.backward()',
        'print(v.grad)',
      ],
      isaret: {
        graf: [3, 4, 5],
        carp: [6],
        topla: [6],
        sigma: [6],
        kayip: [6, 7],
        'geri-bas': [8],
        'geri-y': [8],
        'geri-z': [8],
        'geri-ub': [8],
        'geri-wx': [8, 9],
        ozet: [8, 9],
      },
    },
  },
});
