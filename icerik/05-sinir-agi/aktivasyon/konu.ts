import type { StatePatch, Step } from '@root101/cekirdek';
import { konuTanimla, type Alet, type Uretim, type VeriTanimi } from '@/lib/konu.ts';
import { AKTIVASYON } from '@/lib/sinir.ts';

// Yatay eksen nöronun toplamı z, dikey eksen aktivasyonun çıktısı.
export const EKSEN_A: VeriTanimi = { xMin: -5, xMax: 5, yMin: -1.5, yMax: 3, xAdim: 1, yAdim: 0.5 };
export const FONKLAR = ['adim', 'sigmoid', 'tanh', 'relu'] as const;
const RENK = { adim: 'murekkep', sigmoid: 'rota', tanh: 'gol', relu: 'pirinc' } as const;

export function hesapla(g: Readonly<Record<string, number>>) {
  const z = g['z'] ?? 1.5;
  const f = (ad: string) => (AKTIVASYON[ad] ?? (() => 0))(z);
  return {
    z,
    adim: f('adim'),
    sigmoid: f('sigmoid'),
    tanh: f('tanh'),
    relu: f('relu'),
    sTurev: f('sigmoidTurev'),
    tTurev: f('tanhTurev'),
    rTurev: f('reluTurev'),
  };
}

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const h = hesapla(girdi);
  const egri = (ad: (typeof FONKLAR)[number], opacity = 1): StatePatch => ({
    [`egri-${ad}`]: { fonk: ad, renk: RENK[ad], opacity },
    [`nokta-${ad}`]: { x: h.z, y: Math.min(EKSEN_A.yMax, h[ad]), renk: RENK[ad], opacity },
  });
  const soldur = (adlar: readonly (typeof FONKLAR)[number][]) => Object.assign({}, ...adlar.map((a) => egri(a, 0.3))) as StatePatch;
  const dikey: StatePatch = { 'parca-z': { x0: h.z, y0: EKSEN_A.yMin, x: h.z, y: EKSEN_A.yMax, renk: 'soluk' } };
  const deger = { z: h.z, adim: h.adim, sigmoid: h.sigmoid, tanh: h.tanh, relu: h.relu };
  const hesap = { sTurev: h.sTurev, tTurev: h.tTurev, rTurev: h.rTurev };
  const steps: Step[] = [
    { id: 'adim', duration: 900, patch: { ...dikey, ...egri('adim') } },
    { id: 'sigmoid', duration: 900, patch: { ...soldur(['adim']), ...egri('sigmoid') } },
    { id: 'tanh', duration: 900, patch: { ...soldur(['adim', 'sigmoid']), ...egri('tanh') } },
    { id: 'relu', duration: 900, patch: { ...soldur(['adim', 'sigmoid', 'tanh']), ...egri('relu') } },
    { id: 'karsilastir', duration: 800, patch: Object.assign({}, ...FONKLAR.map((a) => egri(a))) as StatePatch },
    {
      id: 'turev',
      duration: 1000,
      patch: {
        ...soldur(FONKLAR),
        'egri-sturev': { fonk: 'sigmoidTurev', renk: 'rota' },
        'egri-rturev': { fonk: 'reluTurev', renk: 'pirinc' },
      },
    },
    { id: 'secim', duration: 500 },
    { id: 'ozet', duration: 500 },
  ];
  return { timeline: { initial: { deger, hesap }, steps } };
}

// z değeri, dikey kesik çizginin alt ucundan yatayda çekilir.
const zAleti: Alet = {
  id: 'z',
  girdiler: ['z'],
  yon: 'x',
  yer: (g, f) => (f['parca-z'] ? { x: g['z'] ?? 1.5, y: EKSEN_A.yMin + 0.25 } : null),
  tasi: (n) => ({ z: n.x }),
};

export default konuTanimla({
  unite: 'sinir-agi',
  slug: 'aktivasyon',
  sira: 2,
  sahne: { tur: 'veri', veri: EKSEN_A },
  onKosul: ['sinir-agi/noron', 'matematik/turev'],
  ilgili: ['derin-egitim/kaybolan-gradyan', 'siniflandirma/lojistik-regresyon'],
  girdiler: [{ id: 'z', min: -5, max: 5, adim: 0.1, varsayilan: 1.5 }],
  aletler: [zAleti],
  uret,
  defter: {
    hesapla: (g) => {
      const h = hesapla(g);
      return [h.adim, h.sigmoid, h.tanh, h.relu, h.sTurev, h.tTurev, h.rTurev];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'import math',
        '',
        'def adim(z):',
        '    return 1 if z >= 0 else 0',
        'def sigmoid(z):',
        '    return 1 / (1 + math.exp(-z))',
        'def relu(z):',
        '    return max(0, z)',
        '',
        'z = {z}',
        'print(adim(z), sigmoid(z),',
        '      math.tanh(z), relu(z))',
        's = sigmoid(z)',
        'print(s * (1 - s), 1 if z > 0 else 0)',
      ],
      isaret: { adim: [3, 4], sigmoid: [5, 6], tanh: [12], relu: [7, 8], karsilastir: [11, 12], turev: [13, 14], secim: [7, 8], ozet: [3, 4, 5, 6, 7, 8] },
    },
    kutuphane: {
      kutuphane: 'PyTorch',
      satirlar: [
        'import torch',
        '',
        'z = torch.tensor({z},',
        '                 requires_grad=True)',
        'for f in [torch.sigmoid, torch.tanh,',
        '          torch.relu]:',
        '    y = f(z)',
        '    y.backward()',
        '    print(y.item(), z.grad.item())',
        '    z.grad = None',
      ],
      isaret: { adim: [3, 4], sigmoid: [5], tanh: [5], relu: [6], karsilastir: [7], turev: [8, 9], secim: [5, 6], ozet: [5, 6, 7] },
    },
  },
});
