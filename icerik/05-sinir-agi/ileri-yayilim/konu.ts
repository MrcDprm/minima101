import type { Step } from '@root101/cekirdek';
import { konuTanimla, type Uretim } from '@/lib/konu.ts';
import { AG_ALETLER, AG_GIRDI, agDugum, agirliklar, agKenar, geri } from '@/lib/kucuk-ag.ts';

// İki girdili, iki gizli nöronlu, tek çıktılı sigmoid ağda bir girdinin ağdan geçişi ve kaybı. Gizli düğümler önce
// ağırlıklı toplamı, sonra sigmoidden geçmiş değeri gösterir.
export function hesapla(g: Readonly<Record<string, number>>) {
  const w = agirliklar(g);
  const [x1, x2, t] = [g['x1'] ?? 1, g['x2'] ?? 0.5, g['t'] ?? 0];
  return { w, x1, x2, t, ...geri(w, x1, x2, t) };
}

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const h = hesapla(girdi);
  const { w } = h;
  const deger = { x1: h.x1, x2: h.x2, h1: h.h1, h2: h.h2, y: h.y };
  const hesap = { z1: h.z1, z2: h.z2, zy: h.zy, L: h.kayip, t: h.t, b1: w.b1, b2: w.b2, c: w.c };
  const steps: Step[] = [
    { id: 'girdi', duration: 700, patch: { ...agDugum('x1', h.x1, 'x1', 'sol'), ...agDugum('x2', h.x2, 'x2', 'sol') } },
    {
      id: 'gizli-toplam',
      duration: 1000,
      patch: {
        ...agKenar('w11', w.w11),
        ...agKenar('w21', w.w21),
        ...agKenar('w12', w.w12),
        ...agKenar('w22', w.w22),
        ...agDugum('h1', h.z1, 'z1', 'ust', { vurgu: 1 }),
        ...agDugum('h2', h.z2, 'z2', 'alt', { vurgu: 1 }),
      },
    },
    { id: 'gizli-aktivasyon', duration: 900, patch: { 'dugum-h1': { deger: h.h1, ad: 'h1' }, 'dugum-h2': { deger: h.h2, ad: 'h2' } } },
    {
      id: 'cikti-toplam',
      duration: 900,
      patch: {
        'dugum-h1': { vurgu: 0 },
        'dugum-h2': { vurgu: 0 },
        ...agKenar('v1', w.v1),
        ...agKenar('v2', w.v2),
        ...agDugum('y', h.zy, 'zy', 'ust', { vurgu: 1 }),
      },
    },
    { id: 'cikti', duration: 800, patch: { 'dugum-y': { deger: h.y, ad: 'yhat' } } },
    { id: 'kayip', duration: 800, patch: { 'dugum-y': { ad: 'kayip', renk: 'pirinc' } } },
    { id: 'matris', duration: 600, patch: { 'dugum-y': { vurgu: 0 } } },
    { id: 'ozet', duration: 500 },
  ];
  return { timeline: { initial: { deger, hesap }, steps } };
}

export default konuTanimla({
  unite: 'sinir-agi',
  slug: 'ileri-yayilim',
  sira: 6,
  sahne: { tur: 'ag' },
  onKosul: ['sinir-agi/gizli-katman', 'matematik/matris-carpimi'],
  ilgili: ['sinir-agi/geri-yayilim', 'matematik/matris-donusumu'],
  girdiler: AG_GIRDI,
  aletler: AG_ALETLER,
  uret,
  defter: {
    hesapla: (g) => {
      const h = hesapla(g);
      return [h.z1, h.z2, h.h1, h.h2, h.zy, h.y, h.kayip];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'import math',
        '',
        'def s(z):',
        '    return 1 / (1 + math.exp(-z))',
        '',
        'x1, x2, t = {x1}, {x2}, {t}',
        'z1 = {w11} * x1 + {w21} * x2 + {b1}',
        'z2 = {w12} * x1 + {w22} * x2 + {b2}',
        'h1, h2 = s(z1), s(z2)',
        'z = {v1} * h1 + {v2} * h2 + {c}',
        'y = s(z)',
        'L = 0.5 * (y - t) ** 2',
        'print(y, L)',
      ],
      isaret: { girdi: [6], 'gizli-toplam': [7, 8], 'gizli-aktivasyon': [3, 4, 9], 'cikti-toplam': [10], cikti: [11], kayip: [12, 13], matris: [7, 8, 10], ozet: [7, 8, 9, 10, 11] },
    },
    kutuphane: {
      kutuphane: 'PyTorch',
      satirlar: [
        'import torch',
        '',
        'W = torch.tensor([[{w11}, {w21}],',
        '                  [{w12}, {w22}]])',
        'b = torch.tensor([{b1}, {b2}])',
        'V = torch.tensor([{v1}, {v2}])',
        'x = torch.tensor([{x1}, {x2}])',
        'h = torch.sigmoid(W @ x + b)',
        'y = torch.sigmoid(V @ h + {c})',
        'print(y, 0.5 * (y - {t}) ** 2)',
      ],
      isaret: { girdi: [7], 'gizli-toplam': [3, 4, 5, 8], 'gizli-aktivasyon': [8], 'cikti-toplam': [6, 9], cikti: [9], kayip: [10], matris: [3, 4, 5, 6, 8, 9], ozet: [8, 9, 10] },
    },
  },
});
