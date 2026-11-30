import type { StatePatch, Step } from '@root101/cekirdek';
import { konuTanimla, type Uretim } from '@/lib/konu.ts';
import { dogruAletleri, EKSEN, enKucukKareler, METRE_UST, mse, noktaAletleri, veriGirdileri, veriOf } from '@/lib/veri.ts';

export function hesapla(g: Readonly<Record<string, number>>) {
  const { x, y } = veriOf(g);
  const [w, b] = [g['w'] ?? 1.2, g['b'] ?? 10];
  const f = (t: number) => w * t + b;
  const hatalar = x.map((a, i) => (y[i] ?? 0) - f(a));
  // En büyük hata: mutlak değeri en büyük olan, eşitlikte ilk gün.
  const en = hatalar.reduce((m, e, i) => (Math.abs(e) > Math.abs(hatalar[m] ?? 0) ? i : m), 0);
  const eniyi = enKucukKareler(x, y);
  return {
    x,
    y,
    w,
    b,
    f,
    hatalar,
    en,
    toplam: hatalar.reduce((t, e) => t + e, 0),
    mse: mse(x, y, f),
    eniyi,
    eniyiMse: mse(x, y, (t) => eniyi.w * t + eniyi.b),
  };
}

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const h = hesapla(girdi);
  const noktalar: StatePatch = Object.fromEntries(h.x.map((a, i) => [`nokta-${i}`, { x: a, y: h.y[i] ?? 0 }]));
  // Nokta doğrunun üstündeyse hata artı, göl mavisi; altındaysa eksi, rota kırmızısı.
  const renk = (e: number) => (e >= 0 ? 'gol' : 'rota');
  const hata = (i: number): StatePatch => {
    const a = h.x[i] ?? 0;
    const e = h.hatalar[i] ?? 0;
    return { [`parca-e${i}`]: { x0: a, y0: h.y[i] ?? 0, x: a, y: h.f(a), renk: renk(e) } };
  };
  const kare = (i: number): StatePatch => {
    const a = h.x[i] ?? 0;
    return { [`kare-${i}`]: { x: a, y0: h.y[i] ?? 0, y: h.f(a), renk: renk(h.hatalar[i] ?? 0) } };
  };
  const hepsi = (f: (i: number) => StatePatch) => Object.assign({}, ...h.x.map((_, i) => f(i))) as StatePatch;
  const en = h.en;
  const deger = { w: h.w, b: h.b, mse: h.mse };
  const hesap = {
    gun: en + 1,
    gy: h.y[en] ?? 0,
    gt: h.f(h.x[en] ?? 0),
    ge: h.hatalar[en] ?? 0,
    toplam: h.toplam,
    eniyiMse: h.eniyiMse,
    eniyiW: h.eniyi.w,
    eniyiB: h.eniyi.b,
  };
  const steps: Step[] = [
    { id: 'model', duration: 800, patch: { ...noktalar, 'cizgi-model': { w: h.w, b: h.b, renk: 'murekkep', etiket: 'model' } } },
    { id: 'hata', duration: 700, patch: hata(en) },
    { id: 'hatalar', duration: 800, patch: hepsi(hata) },
    { id: 'isaret', duration: 500 },
    { id: 'kare', duration: 1000, patch: hepsi(kare) },
    { id: 'ortalama', duration: 800, patch: { metre: { deger: h.mse, ust: METRE_UST, etiket: 'metre' } } },
    { id: 'eniyi', duration: 900, patch: { 'cizgi-eniyi': { w: h.eniyi.w, b: h.eniyi.b, renk: 'gol', kesik: 1, etiket: 'eniyi' } } },
    { id: 'ozet', duration: 500 },
  ];
  const uyari = h.mse <= h.eniyiMse * 1.02 + 1e-9 ? 'yakin' : undefined;
  return { timeline: { initial: { deger, hesap }, steps }, ...(uyari ? { uyari } : {}) };
}

export default konuTanimla({
  unite: 'ornekten-ogrenmek',
  slug: 'kayip-fonksiyonu',
  sira: 4,
  sahne: { tur: 'veri', veri: EKSEN },
  onKosul: ['ornekten-ogrenmek/dogrusal-regresyon'],
  ilgili: ['ornekten-ogrenmek/en-kucuk-kareler', 'ornekten-ogrenmek/gradyan-inisi', 'ornekten-ogrenmek/regresyon-olcutleri'],
  girdiler: [{ id: 'w', min: 0, max: 3, adim: 0.05, varsayilan: 1.2 }, { id: 'b', min: 0, max: 40, adim: 1, varsayilan: 10 }, ...veriGirdileri()],
  aletler: [...dogruAletleri('cizgi-model'), ...noktaAletleri],
  uret,
  defter: {
    hesapla: (g) => {
      const h = hesapla(g);
      return [h.mse, h.eniyiMse, h.toplam];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'w, b = {w}, {b}',
        'x = [{x0:t}, {x1:t}, {x2:t}, {x3:t}, {x4:t}, {x5:t}, {x6:t}, {x7:t}]',
        'y = [{y0:t}, {y1:t}, {y2:t}, {y3:t}, {y4:t}, {y5:t}, {y6:t}, {y7:t}]',
        '',
        'toplam = 0',
        'for a, gercek in zip(x, y):',
        '    hata = gercek - (w * a + b)',
        '    toplam += hata ** 2',
        'mse = toplam / len(x)',
        'print(mse)',
      ],
      isaret: { model: [1, 2, 3], hata: [7], hatalar: [6, 7], isaret: [7], kare: [8], ortalama: [9, 10], eniyi: [9], ozet: [6, 7, 8, 9] },
    },
    kutuphane: {
      kutuphane: 'scikit-learn',
      satirlar: [
        'import numpy as np',
        'from sklearn.metrics import \\',
        '    mean_squared_error',
        '',
        'x = np.array([{x0:t}, {x1:t}, {x2:t}, {x3:t},',
        '              {x4:t}, {x5:t}, {x6:t}, {x7:t}])',
        'y = np.array([{y0:t}, {y1:t}, {y2:t}, {y3:t},',
        '              {y4:t}, {y5:t}, {y6:t}, {y7:t}])',
        'tahmin = {w} * x + {b}',
        'print(mean_squared_error(y, tahmin))',
      ],
      isaret: { model: [5, 6, 7, 8, 9], hata: [9], hatalar: [9], isaret: [9], kare: [10], ortalama: [10], eniyi: [10], ozet: [10] },
    },
  },
});
