import type { StatePatch, Step } from '@root101/cekirdek';
import { konuTanimla, type Alet, type Uretim } from '@/lib/konu.ts';
import { dogruAletleri, EKSEN, N, noktaAletleri, veriGirdileri, veriOf } from '@/lib/veri.ts';

// Model bir doğru: tahmin = w · x + b. Eğim üçgeni 20 ile 25 derece arasında çizilir.
const UCGEN = [20, 25] as const;

export function hesapla(g: Readonly<Record<string, number>>) {
  const { x, y } = veriOf(g);
  const [w, b] = [g['w'] ?? 1.2, g['b'] ?? 10];
  const gun = Math.min(N, Math.max(1, Math.round(g['gun'] ?? 6)));
  const yeni = g['yeni'] ?? 27;
  const f = (t: number) => w * t + b;
  const [gx, gy] = [x[gun - 1] ?? 0, y[gun - 1] ?? 0];
  return { x, y, w, b, gun, yeni, f, gx, gy, gt: f(gx), yt: f(yeni) };
}

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const h = hesapla(girdi);
  const noktalar: StatePatch = Object.fromEntries(h.x.map((a, i) => [`nokta-${i}`, { x: a, y: h.y[i] ?? 0 }]));
  const [u0, u1] = UCGEN;
  const deger = { w: h.w, b: h.b, x: h.gx, tahmin: h.gt };
  const hesap = { gun: h.gun, gx: h.gx, gy: h.gy, gt: h.gt, gfark: h.gy - h.gt, yeni: h.yeni, yt: h.yt, w5: 5 * h.w };
  const steps: Step[] = [
    { id: 'veri', duration: 700, patch: noktalar },
    { id: 'dogru', duration: 900, patch: { 'cizgi-model': { w: h.w, b: h.b, renk: 'rota', etiket: 'model' } } },
    {
      id: 'egim',
      duration: 800,
      patch: {
        'parca-yatay': { x0: u0, y0: h.f(u0), x: u1, y: h.f(u0), renk: 'murekkep', kesik: 0 },
        'parca-dikey': { x0: u1, y0: h.f(u0), x: u1, y: h.f(u1), renk: 'murekkep', kesik: 0, etiket: 'artis' },
      },
    },
    {
      id: 'kesisim',
      duration: 700,
      patch: { 'parca-yatay': null, 'parca-dikey': null, 'nokta-b': { x: 0, y: h.b, renk: 'pirinc', etiket: 'b', yer: 'alt' } },
    },
    {
      id: 'tahmin',
      duration: 900,
      patch: {
        'nokta-b': null,
        'parca-fark': { x0: h.gx, y0: h.gy, x: h.gx, y: h.gt, renk: 'rota' },
        'nokta-tahmin': { x: h.gx, y: h.gt, renk: 'rota', bos: 1 },
      },
    },
    {
      id: 'yeni',
      duration: 900,
      patch: {
        'parca-fark': null,
        'nokta-tahmin': null,
        'parca-yeni': { x0: h.yeni, y0: 0, x: h.yeni, y: h.yt, renk: 'soluk' },
        'nokta-yeni': { x: h.yeni, y: h.yt, renk: 'pirinc' },
      },
    },
    { id: 'ayar', duration: 500, patch: { 'parca-yeni': null, 'nokta-yeni': null } },
    { id: 'ozet', duration: 500 },
  ];
  return { timeline: { initial: { deger, hesap }, steps } };
}

// Tahminin gösterildiği gün yatayda, yarının sıcaklığı da yatayda kaydırılır.
const yeniAleti: Alet = {
  id: 'yeni',
  girdiler: ['yeni'],
  yon: 'x',
  yer: (g, f) => (f['nokta-yeni'] ? { x: g['yeni'] ?? 27, y: Math.min(EKSEN.yMax, Math.max(EKSEN.yMin, hesapla(g).yt)) } : null),
  tasi: (n) => ({ yeni: n.x }),
};

export default konuTanimla({
  unite: 'ornekten-ogrenmek',
  slug: 'dogrusal-regresyon',
  sira: 3,
  sahne: { tur: 'veri', veri: EKSEN },
  onKosul: ['ornekten-ogrenmek/veri', 'matematik/turev'],
  ilgili: ['ornekten-ogrenmek/kayip-fonksiyonu', 'ornekten-ogrenmek/cok-degiskenli-regresyon', 'siniflandirma/lojistik-regresyon'],
  girdiler: [
    { id: 'w', min: 0, max: 3, adim: 0.05, varsayilan: 1.2 },
    { id: 'b', min: 0, max: 40, adim: 1, varsayilan: 10 },
    { id: 'gun', min: 1, max: N, adim: 1, varsayilan: 6 },
    { id: 'yeni', min: 8, max: 34, adim: 1, varsayilan: 27 },
    ...veriGirdileri(),
  ],
  aletler: [...dogruAletleri('cizgi-model'), ...noktaAletleri, yeniAleti],
  uret,
  defter: {
    hesapla: (g) => {
      const h = hesapla(g);
      return [h.gt, h.yt, h.gy - h.gt];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'w = {w}',
        'b = {b}',
        '',
        'def tahmin(x):',
        '    return w * x + b',
        '',
        'x = [{x0:t}, {x1:t}, {x2:t}, {x3:t}, {x4:t}, {x5:t}, {x6:t}, {x7:t}]',
        'y = [{y0:t}, {y1:t}, {y2:t}, {y3:t}, {y4:t}, {y5:t}, {y6:t}, {y7:t}]',
        'i = {gun:t} - 1',
        'print(tahmin(x[i]), y[i])',
        'print(tahmin({yeni:t}))',
      ],
      isaret: { veri: [7, 8], dogru: [1, 2, 4, 5], egim: [1, 5], kesisim: [2, 5], tahmin: [9, 10], yeni: [11], ayar: [1, 2], ozet: [4, 5] },
    },
    kutuphane: {
      kutuphane: 'NumPy',
      satirlar: [
        'import numpy as np',
        '',
        'x = np.array([{x0:t}, {x1:t}, {x2:t}, {x3:t},',
        '              {x4:t}, {x5:t}, {x6:t}, {x7:t}])',
        'w, b = {w}, {b}',
        'tahminler = w * x + b',
        'print(tahminler)',
        'print(w * {yeni:t} + b)',
      ],
      isaret: { veri: [3, 4], dogru: [5, 6], egim: [5], kesisim: [5], tahmin: [6, 7], yeni: [8], ayar: [5], ozet: [6] },
    },
  },
});
