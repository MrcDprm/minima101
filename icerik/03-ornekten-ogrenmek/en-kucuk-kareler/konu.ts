import type { StatePatch, Step } from '@root101/cekirdek';
import { konuTanimla, type Uretim } from '@/lib/konu.ts';
import { EKSEN, enKucukKareler, METRE_UST, mse, N, noktaAletleri, veriGirdileri, veriOf } from '@/lib/veri.ts';

export function hesapla(g: Readonly<Record<string, number>>) {
  const { x, y } = veriOf(g);
  const e = enKucukKareler(x, y);
  const gun = Math.min(N, Math.max(1, Math.round(g['gun'] ?? 8)));
  const [gx, gy] = [x[gun - 1] ?? 0, y[gun - 1] ?? 0];
  return { x, y, ...e, gun, gx, gy, dx: gx - e.xOrt, dy: gy - e.yOrt, mse: mse(x, y, (t) => e.w * t + e.b) };
}

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const h = hesapla(girdi);
  const f = (t: number) => h.w * t + h.b;
  const noktalar: StatePatch = Object.fromEntries(h.x.map((a, i) => [`nokta-${i}`, { x: a, y: h.y[i] ?? 0 }]));
  // Bir günün ortalamadan uzaklığı: yatayda x sapması, dikeyde y sapması.
  const sapma = (i: number, opacity = 1): StatePatch => {
    const [a, c] = [h.x[i] ?? 0, h.y[i] ?? 0];
    return {
      [`parca-dx${i}`]: { x0: h.xOrt, y0: c, x: a, y: c, renk: 'gol', opacity },
      [`parca-dy${i}`]: { x0: a, y0: h.yOrt, x: a, y: c, renk: 'rota', opacity },
    };
  };
  const k = h.gun - 1;
  const deger = { w: h.w, b: h.b, mse: h.mse };
  const hesap = { xOrt: h.xOrt, yOrt: h.yOrt, sxy: h.sxy, sxx: h.sxx, gun: h.gun, dx: h.dx, dy: h.dy, dxdy: h.dx * h.dy };
  const steps: Step[] = [
    { id: 'veri', duration: 700, patch: noktalar },
    {
      id: 'ortalama',
      duration: 900,
      patch: {
        'parca-xo': { x0: h.xOrt, y0: EKSEN.yMin, x: h.xOrt, y: EKSEN.yMax, renk: 'soluk' },
        'parca-yo': { x0: EKSEN.xMin, y0: h.yOrt, x: EKSEN.xMax, y: h.yOrt, renk: 'soluk' },
        'nokta-ort': { x: h.xOrt, y: h.yOrt, renk: 'pirinc', etiket: 'ort', yer: 'alt' },
      },
    },
    { id: 'sapma', duration: 800, patch: sapma(k) },
    { id: 'toplam', duration: 900, patch: Object.assign({}, ...h.x.map((_, i) => sapma(i, i === k ? 1 : 0.45))) as StatePatch },
    {
      id: 'egim',
      duration: 1000,
      patch: {
        ...Object.fromEntries(h.x.flatMap((_, i) => [[`parca-dx${i}`, null], [`parca-dy${i}`, null]])),
        'cizgi-eniyi': { w: h.w, b: h.b, renk: 'rota', etiket: 'eniyi' },
      },
    },
    { id: 'kesisim', duration: 700, patch: { 'nokta-b': { x: 0, y: h.b, renk: 'pirinc', etiket: 'b', yer: 'alt' } } },
    {
      id: 'kayip',
      duration: 900,
      patch: {
        'nokta-b': null,
        ...Object.fromEntries(h.x.map((a, i) => [`parca-e${i}`, { x0: a, y0: h.y[i] ?? 0, x: a, y: f(a), renk: 'rota' }])),
        metre: { deger: h.mse, ust: METRE_UST, etiket: 'metre' },
      },
    },
    { id: 'surukle', duration: 500 },
    { id: 'ozet', duration: 500 },
  ];
  return { timeline: { initial: { deger, hesap }, steps }, ...(h.tekil ? { uyari: 'tekil' } : {}) };
}

export default konuTanimla({
  unite: 'ornekten-ogrenmek',
  slug: 'en-kucuk-kareler',
  sira: 5,
  sahne: { tur: 'veri', veri: EKSEN },
  onKosul: ['ornekten-ogrenmek/kayip-fonksiyonu', 'matematik/turev'],
  ilgili: ['ornekten-ogrenmek/gradyan-inisi', 'ornekten-ogrenmek/cok-degiskenli-regresyon'],
  girdiler: [{ id: 'gun', min: 1, max: N, adim: 1, varsayilan: 8 }, ...veriGirdileri()],
  aletler: noktaAletleri,
  uret,
  defter: {
    hesapla: (g) => {
      const h = hesapla(g);
      return [h.w, h.b, h.xOrt, h.yOrt, h.mse];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'x = [{x0:t}, {x1:t}, {x2:t}, {x3:t}, {x4:t}, {x5:t}, {x6:t}, {x7:t}]',
        'y = [{y0:t}, {y1:t}, {y2:t}, {y3:t}, {y4:t}, {y5:t}, {y6:t}, {y7:t}]',
        'n = len(x)',
        'xo = sum(x) / n',
        'yo = sum(y) / n',
        'sxy = sum((a - xo) * (c - yo)',
        '          for a, c in zip(x, y))',
        'sxx = sum((a - xo) ** 2 for a in x)',
        'w = sxy / sxx',
        'b = yo - w * xo',
        'print(w, b)',
      ],
      isaret: { veri: [1, 2], ortalama: [3, 4, 5], sapma: [6, 7], toplam: [6, 7, 8], egim: [9], kesisim: [10], kayip: [11], surukle: [1, 2], ozet: [9, 10] },
    },
    kutuphane: {
      kutuphane: 'NumPy',
      satirlar: [
        'import numpy as np',
        '',
        'x = np.array([{x0:t}, {x1:t}, {x2:t}, {x3:t},',
        '              {x4:t}, {x5:t}, {x6:t}, {x7:t}])',
        'y = np.array([{y0:t}, {y1:t}, {y2:t}, {y3:t},',
        '              {y4:t}, {y5:t}, {y6:t}, {y7:t}])',
        'w, b = np.polyfit(x, y, 1)',
        'print(w, b)',
      ],
      isaret: { veri: [3, 4, 5, 6], ortalama: [7], sapma: [7], toplam: [7], egim: [7], kesisim: [7], kayip: [8], surukle: [3, 4, 5, 6], ozet: [7, 8] },
    },
  },
});
