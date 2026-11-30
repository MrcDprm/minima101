import type { StatePatch, Step } from '@root101/cekirdek';
import { esitMi, konuTanimla, type Alet, type Uretim } from '@/lib/konu.ts';

// Üç çark: x, u ve y. Çarkların hız oranı yarıçaplarının oranıdır: du/dx = rx / ru, dy/du = ru / ry.
export const RU = 40;
const DIS = 7;
const CY = 128;

export function yerlesim(a: number, b: number) {
  const rx = a * RU;
  const ry = RU / b;
  const genislik = 2 * rx + 2 * RU + 2 * ry + 2 * DIS;
  const bas = (560 - genislik) / 2;
  const cxX = bas + rx;
  const cxU = cxX + rx + RU + DIS;
  const cxY = cxU + RU + ry + DIS;
  return { rx, ry, cxX, cxU, cxY };
}

export const zincir = (a: number, b: number) => ({ duDx: a, dyDu: b, dyDx: a * b });

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const a = girdi['a'] ?? 2;
  const b = girdi['b'] ?? 1.5;
  const { rx, ry, cxX, cxU, cxY } = yerlesim(a, b);
  // x çarkının açısına göre diğerleri: u ters yönde a katı, y aynı yönde a · b katı döner.
  const acilar = (ax: number) => ({ x: ax, u: -ax * a, y: ax * a * b });
  const durum = (ax: number, vurgu: string, sayac: Record<string, string>): StatePatch => {
    const t = acilar(ax);
    return {
      'cark-x': { aci: t.x, vurgu: vurgu.includes('x') ? 1 : 0, sayac: sayac['x'] ?? '' },
      'cark-u': { aci: t.u, vurgu: vurgu.includes('u') ? 1 : 0, sayac: sayac['u'] ?? '' },
      'cark-y': { aci: t.y, vurgu: vurgu.includes('y') ? 1 : 0, sayac: sayac['y'] ?? '' },
    };
  };
  const x1 = 360;
  const x2 = x1 + 360 / a;
  const x3 = x2 + 360;
  const steps: Step[] = [
    {
      id: 'carklar',
      duration: 600,
      patch: {
        'cark-x': { cx: cxX, cy: CY, r: rx, aci: 0, ad: 'x', sayac: '' },
        'cark-u': { cx: cxU, cy: CY, r: RU, aci: 0, ad: 'u', sayac: '' },
        'cark-y': { cx: cxY, cy: CY, r: ry, aci: 0, ad: 'y', sayac: '' },
      },
    },
    { id: 'xu', duration: 1800, patch: durum(x1, 'xu', { x: 'tur1', u: 'turA' }) },
    { id: 'uy', duration: 1800, patch: durum(x2, 'uy', { u: 'tur1', y: 'turB' }) },
    { id: 'xy', duration: 1800, patch: durum(x3, 'xy', { x: 'tur1', y: 'turAB' }) },
    { id: 'formul', duration: 500 },
    { id: 'ag', duration: 500 },
  ];
  return { timeline: { initial: { deger: { a, b, ab: a * b } }, steps } };
}

// x ve y çarklarının tepesi yukarı ya da aşağı çekilerek çark büyütülüp küçültülür. Çarkların merkezi aynı
// yükseklikte olduğu için yarıçap, tepenin merkezden uzaklığıdır: a = rx / ru, b = ru / ry.
const carkAletleri: readonly Alet[] = (
  [
    ['x', 'a', (r: number) => r / RU],
    ['y', 'b', (r: number) => RU / r],
  ] as const
).map(([cark, girdi, oran]) => ({
  id: cark,
  girdiler: [girdi],
  yon: 'y' as const,
  yer: (g, frame) => {
    const e = frame[`cark-${cark}`];
    const y = yerlesim(g['a'] ?? 2, g['b'] ?? 1.5);
    const r = cark === 'x' ? y.rx : y.ry;
    if (!e || typeof e['r'] !== 'number' || typeof e['cx'] !== 'number' || !esitMi(e['r'], r)) return null;
    return { x: e['cx'], y: CY - r };
  },
  tasi: (n) => ({ [girdi]: oran(Math.max(1, CY - n.y)) }),
}));

export default konuTanimla({
  unite: 'matematik',
  slug: 'zincir-kurali',
  sira: 8,
  sahne: { tur: 'carklar' },
  onKosul: ['matematik/turev'],
  ilgili: ['sinir-agi/geri-yayilim', 'sinir-agi/hesaplama-grafigi', 'matematik/gradyan'],
  girdiler: [
    { id: 'a', min: 0.5, max: 2.5, adim: 0.5, varsayilan: 2 },
    { id: 'b', min: 0.5, max: 2, adim: 0.5, varsayilan: 1.5 },
  ],
  aletler: carkAletleri,
  uret,
  defter: {
    hesapla: (g) => {
      const z = zincir(g['a'] ?? 2, g['b'] ?? 1.5);
      return [z.duDx, z.dyDu, z.dyDx];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'def g(x):',
        '    return {a} * x',
        'def f(u):',
        '    return {b} * u',
        '',
        'x, h = 1.0, 1e-6',
        'u = g(x)',
        'du_dx = (g(x + h) - u) / h',
        'dy_du = (f(u + h) - f(u)) / h',
        'print(du_dx, dy_du, du_dx * dy_du)',
      ],
      isaret: { carklar: [1, 2, 3, 4], xu: [8], uy: [9], xy: [10], formul: [10], ag: [10] },
    },
    kutuphane: {
      kutuphane: 'PyTorch',
      satirlar: [
        'import torch',
        '',
        'x = torch.tensor(1.0,',
        '                 requires_grad=True)',
        'u = {a} * x',
        'y = {b} * u',
        'y.backward()',
        'print(x.grad)',
      ],
      isaret: { carklar: [5, 6], xu: [5], uy: [6], xy: [7, 8], formul: [7], ag: [7, 8] },
    },
  },
});
