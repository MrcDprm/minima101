import type { StatePatch, Step } from '@root101/cekirdek';
import { konuTanimla, type Uretim } from '@/lib/konu.ts';
import { AG_ALETLER, AG_GIRDI, AG_KENAR, AGIRLIK_ADLARI, agDugum, agirliklar, agKenar, geri, ileri, type AgAgirlik } from '@/lib/kucuk-ag.ts';

// Geri yayılım: ileri yayılım konusundaki ağın kaybından başlayıp hata sondan başa doğru taşınır. Önce çıktı
// nöronunun hatası, sonra çıktıya giden ağırlıkların gradyanı, sonra gizli nöronların hatası ve ilk katmanın
// gradyanı. Sonunda her ağırlık w ← w − η · ∂L/∂w ile bir kez güncellenir ve kayıp yeniden hesaplanır.
export function hesapla(g: Readonly<Record<string, number>>) {
  const w = agirliklar(g);
  const [x1, x2, t, lr] = [g['x1'] ?? 1, g['x2'] ?? 0.5, g['t'] ?? 0, g['lr'] ?? 1];
  const r = geri(w, x1, x2, t);
  const yeni = Object.fromEntries(AGIRLIK_ADLARI.map((id) => [id, w[id] - lr * r.gradyan[id]])) as AgAgirlik;
  const sonra = ileri(yeni, x1, x2);
  return { w, x1, x2, t, lr, ...r, yeni, sonra, kayip2: 0.5 * (sonra.y - t) ** 2 };
}

// Gradyan ve yeni ağırlık yazıları etiketlerde: g11 → {g11:3}, n11 → {n11:3}.
const ETIKET: Readonly<Record<string, string>> = { w11: '11', w21: '21', w12: '12', w22: '22', v1: 'v1', v2: 'v2' };

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const h = hesapla(girdi);
  const { w, gradyan, yeni } = h;
  const yazilar = (onek: string, ids: readonly string[]): StatePatch => Object.fromEntries(ids.map((id) => [`kenar-${id}`, { yazi: `${onek}${ETIKET[id]}` }]));
  const deger = { x1: h.x1, x2: h.x2, h1: h.h1, h2: h.h2, y: h.y };
  const hesap = {
    t: h.t,
    lr: h.lr,
    L: h.kayip,
    L2: h.kayip2,
    y2: h.sonra.y,
    dy: h.dy,
    d1: h.d1,
    d2: h.d2,
    ...Object.fromEntries(AGIRLIK_ADLARI.map((id) => [`g${ETIKET[id] ?? id}`, gradyan[id]])),
    ...Object.fromEntries(AGIRLIK_ADLARI.map((id) => [`n${ETIKET[id] ?? id}`, yeni[id]])),
  };
  const tum = AG_KENAR.map(([id]) => id);
  const steps: Step[] = [
    {
      id: 'ileri',
      duration: 900,
      patch: {
        ...agDugum('x1', h.x1, 'x1', 'sol'),
        ...agDugum('x2', h.x2, 'x2', 'sol'),
        ...agDugum('h1', h.h1, 'h1', 'ust'),
        ...agDugum('h2', h.h2, 'h2', 'alt'),
        ...agDugum('y', h.y, 'yhat', 'ust'),
        ...Object.assign({}, ...tum.map((id) => agKenar(id, w[id]))),
      },
    },
    { id: 'kayip', duration: 700, patch: { 'dugum-y': { ad: 'kayip', vurgu: 1 } } },
    { id: 'cikti-hata', duration: 900, patch: { 'dugum-y': { ad: 'dy', renk: 'pirinc' } } },
    { id: 'cikti-gradyan', duration: 900, patch: { 'dugum-y': { vurgu: 0 }, ...yazilar('g', ['v1', 'v2']) } },
    {
      id: 'gizli-hata',
      duration: 900,
      patch: { 'dugum-h1': { ad: 'd1', renk: 'pirinc', vurgu: 1 }, 'dugum-h2': { ad: 'd2', renk: 'pirinc', vurgu: 1 } },
    },
    { id: 'gizli-gradyan', duration: 900, patch: { 'dugum-h1': { vurgu: 0 }, 'dugum-h2': { vurgu: 0 }, ...yazilar('g', ['w11', 'w21', 'w12', 'w22']) } },
    {
      id: 'guncelle',
      duration: 900,
      patch: {
        ...yazilar('n', tum),
        'dugum-y': { ad: 'yhat', renk: '' },
        'dugum-h1': { ad: 'h1', renk: '' },
        'dugum-h2': { ad: 'h2', renk: '' },
      },
    },
    {
      id: h.kayip2 < h.kayip ? 'azaldi' : 'artti',
      duration: 900,
      patch: {
        ...Object.assign({}, ...tum.map((id) => agKenar(id, yeni[id], { yazi: '' }))),
        'dugum-h1': { deger: h.sonra.h1 },
        'dugum-h2': { deger: h.sonra.h2 },
        'dugum-y': { deger: h.sonra.y, ad: 'yeni', vurgu: 1 },
      },
    },
    { id: 'ozet', duration: 500, patch: { 'dugum-y': { vurgu: 0 } } },
  ];
  return { timeline: { initial: { deger, hesap }, steps } };
}

export default konuTanimla({
  unite: 'sinir-agi',
  slug: 'geri-yayilim',
  sira: 8,
  sahne: { tur: 'ag' },
  onKosul: ['sinir-agi/hesaplama-grafigi', 'sinir-agi/ileri-yayilim'],
  ilgili: ['ornekten-ogrenmek/gradyan-inisi', 'sinir-agi/egitim-dongusu'],
  girdiler: [...AG_GIRDI, { id: 'lr', min: 0.1, max: 10, adim: 0.1, varsayilan: 1 }],
  aletler: AG_ALETLER,
  uret,
  defter: {
    hesapla: (g) => {
      const h = hesapla(g);
      return [h.kayip, h.dy, h.d1, h.d2, ...AGIRLIK_ADLARI.map((id) => h.gradyan[id]), ...AGIRLIK_ADLARI.map((id) => h.yeni[id]), h.kayip2];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        '# h1, h2 ve y ileri yayılımdan',
        'L = 0.5 * (y - t) ** 2',
        '',
        'dy = (y - t) * y * (1 - y)',
        'gv1, gv2 = dy * h1, dy * h2',
        'd1 = dy * v1 * h1 * (1 - h1)',
        'd2 = dy * v2 * h2 * (1 - h2)',
        'g11, g21 = d1 * x1, d1 * x2',
        'g12, g22 = d2 * x1, d2 * x2',
        '',
        'lr = {lr}',
        'v1 -= lr * gv1',
        'c -= lr * dy',
        'w11 -= lr * g11',
        'b1 -= lr * d1',
        '# diğer ağırlıklar da aynı biçimde',
      ],
      isaret: {
        ileri: [1],
        kayip: [2],
        'cikti-hata': [4],
        'cikti-gradyan': [5],
        'gizli-hata': [6, 7],
        'gizli-gradyan': [8, 9],
        guncelle: [11, 12, 13, 14, 15, 16],
        azaldi: [2],
        artti: [2, 11],
        ozet: [4, 5, 6, 7, 8, 9],
      },
    },
    kutuphane: {
      kutuphane: 'PyTorch',
      satirlar: [
        'import torch',
        'from torch import nn',
        '',
        'ag = nn.Sequential(',
        '    nn.Linear(2, 2), nn.Sigmoid(),',
        '    nn.Linear(2, 1), nn.Sigmoid())',
        'opt = torch.optim.SGD(',
        '    ag.parameters(), lr={lr})',
        'x = torch.tensor([{x1}, {x2}])',
        'L = 0.5 * (ag(x) - {t}) ** 2',
        'opt.zero_grad()',
        'L.backward()',
        'opt.step()',
      ],
      isaret: {
        ileri: [4, 5, 6, 9],
        kayip: [10],
        'cikti-hata': [12],
        'cikti-gradyan': [12],
        'gizli-hata': [12],
        'gizli-gradyan': [12],
        guncelle: [7, 8, 13],
        azaldi: [10],
        artti: [8, 10],
        ozet: [11, 12, 13],
      },
    },
  },
});
