import type { StatePatch, Step } from '@root101/cekirdek';
import { agirlikAleti, dugumAleti } from '@/lib/alet-turleri.ts';
import { konuTanimla, type Uretim } from '@/lib/konu.ts';
import { sigmoid } from '@/lib/sinir.ts';

// Tek bir nöron: iki girdi ve sabit 1, üç ağırlık, bir toplam ve sigmoid. Sabit girdinin ağırlığı b'dir.
export const YER = {
  x1: { x: 90, y: 74 },
  x2: { x: 90, y: 168 },
  bir: { x: 90, y: 262 },
  z: { x: 300, y: 168 },
  y: { x: 470, y: 168 },
} as const;

export function hesapla(g: Readonly<Record<string, number>>) {
  const [x1, x2, w1, w2, b] = [g['x1'] ?? 2, g['x2'] ?? 1, g['w1'] ?? 0.8, g['w2'] ?? -0.5, g['b'] ?? 0.2];
  const [p1, p2] = [x1 * w1, x2 * w2];
  const z = p1 + p2 + b;
  const y = sigmoid(z);
  return { x1, x2, w1, w2, b, p1, p2, z, y };
}

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const h = hesapla(girdi);
  const dugum = (ad: keyof typeof YER, deger: number | null, etiket: string, yer: string): StatePatch => ({
    [`dugum-${ad}`]: { ...YER[ad], ...(deger === null ? {} : { deger }), ad: etiket, yer },
  });
  const kenar = (id: string, a: string, b: string, w: number, ek: Record<string, number | string> = {}): StatePatch => ({ [`kenar-${id}`]: { a, b, w, ...ek } });
  const deger = { z: h.z, y: h.y };
  const hesap = { x1: h.x1, x2: h.x2, w1: h.w1, w2: h.w2, b: h.b, p1: h.p1, p2: h.p2 };
  const steps: Step[] = [
    { id: 'girdiler', duration: 700, patch: { ...dugum('x1', h.x1, 'x1', 'sol'), ...dugum('x2', h.x2, 'x2', 'sol'), ...dugum('bir', 1, 'bir', 'alt') } },
    {
      id: 'agirliklar',
      duration: 800,
      patch: { ...dugum('z', null, 'z', 'ust'), ...kenar('w1', 'x1', 'z', h.w1), ...kenar('w2', 'x2', 'z', h.w2), ...kenar('b', 'bir', 'z', h.b) },
    },
    {
      id: 'carpim',
      duration: 800,
      patch: { ...kenar('w1', 'x1', 'z', h.w1, { yazi: 'p1', etkin: 1 }), ...kenar('w2', 'x2', 'z', h.w2, { yazi: 'p2', etkin: 1 }), ...kenar('b', 'bir', 'z', h.b, { yazi: 'pb', etkin: 1 }) },
    },
    // Toplamdan sonra kutular yeniden ağırlığı gösterir; böylece ağırlıklar her adımda dokunularak değişir.
    {
      id: 'toplam',
      duration: 800,
      patch: { 'dugum-z': { ...YER.z, deger: h.z, ad: 'z', yer: 'ust', vurgu: 1 }, 'kenar-w1': { yazi: '' }, 'kenar-w2': { yazi: '' }, 'kenar-b': { yazi: '' } },
    },
    {
      id: 'aktivasyon',
      duration: 900,
      patch: {
        'dugum-z': { vurgu: 0 },
        ...kenar('wb', 'z', 'y', 1, { yazi: 'sigma', etkin: 1 }),
        'dugum-y': { ...YER.y, deger: h.y, ad: 'y', yer: 'ust', vurgu: 1 },
      },
    },
    { id: h.y >= 0.5 ? 'karar-bir' : 'karar-sifir', duration: 700, patch: { 'dugum-y': { vurgu: 0, renk: h.y >= 0.5 ? 'rota' : 'gol' } } },
    { id: 'ozet', duration: 500 },
  ];
  return { timeline: { initial: { deger, hesap }, steps } };
}

export default konuTanimla({
  unite: 'sinir-agi',
  slug: 'noron',
  sira: 1,
  sahne: { tur: 'ag' },
  onKosul: ['matematik/nokta-carpim', 'siniflandirma/lojistik-regresyon'],
  ilgili: ['sinir-agi/aktivasyon', 'sinir-agi/perceptron', 'ornekten-ogrenmek/cok-degiskenli-regresyon'],
  girdiler: [
    { id: 'x1', min: -3, max: 3, adim: 0.5, varsayilan: 2 },
    { id: 'x2', min: -3, max: 3, adim: 0.5, varsayilan: 1 },
    { id: 'w1', min: -3, max: 3, adim: 0.1, varsayilan: 0.8 },
    { id: 'w2', min: -3, max: 3, adim: 0.1, varsayilan: -0.5 },
    { id: 'b', min: -3, max: 3, adim: 0.1, varsayilan: 0.2 },
  ],
  aletler: [
    dugumAleti('x1', 'x1', YER.x1),
    dugumAleti('x2', 'x2', YER.x2),
    agirlikAleti('w1', 'w1', YER.x1, YER.z),
    agirlikAleti('w2', 'w2', YER.x2, YER.z),
    agirlikAleti('b', 'b', YER.bir, YER.z),
  ],
  uret,
  defter: {
    hesapla: (g) => {
      const h = hesapla(g);
      return [h.z, h.y];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'import math',
        '',
        'x = [{x1}, {x2}]',
        'w = [{w1}, {w2}]',
        'b = {b}',
        '',
        'z = sum(a * c for a, c in zip(x, w))',
        'z = z + b',
        'y = 1 / (1 + math.exp(-z))',
        'print(z, y)',
      ],
      isaret: { girdiler: [3], agirliklar: [4, 5], carpim: [7], toplam: [7, 8], aktivasyon: [9], 'karar-bir': [10], 'karar-sifir': [10], ozet: [7, 8, 9] },
    },
    kutuphane: {
      kutuphane: 'PyTorch',
      satirlar: [
        'import torch',
        '',
        'noron = torch.nn.Linear(2, 1)',
        'with torch.no_grad():',
        '    noron.weight[:] = torch.tensor(',
        '        [[{w1}, {w2}]])',
        '    noron.bias[:] = {b}',
        'x = torch.tensor([{x1}, {x2}])',
        'print(torch.sigmoid(noron(x)))',
      ],
      isaret: { girdiler: [8], agirliklar: [3, 4, 5, 6, 7], carpim: [9], toplam: [9], aktivasyon: [9], 'karar-bir': [9], 'karar-sifir': [9], ozet: [3, 9] },
    },
  },
});
