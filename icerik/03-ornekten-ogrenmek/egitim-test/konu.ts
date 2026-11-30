import type { StatePatch, Step } from '@root101/cekirdek';
import { konuTanimla, type Uretim } from '@/lib/konu.ts';
import { DOGRULAMA, EKSEN, enKucukKareler, kumeAletleri, kumeGirdileri, kumeOf, mse, noktaAletleri, TEST, veriGirdileri, veriOf } from '@/lib/veri.ts';

// Eğitim, dondurmacının sekiz günü; doğrulama ve test, eğitimde hiç kullanılmayan üçer gün.
export function hesapla(g: Readonly<Record<string, number>>) {
  const egitim = veriOf(g);
  const dogrulama = kumeOf(DOGRULAMA, g);
  const test = kumeOf(TEST, g);
  const { w, b } = enKucukKareler(egitim.x, egitim.y);
  const f = (a: number) => w * a + b;
  return {
    egitim,
    dogrulama,
    test,
    w,
    b,
    f,
    eMse: mse(egitim.x, egitim.y, f),
    dMse: mse(dogrulama.x, dogrulama.y, f),
    tMse: mse(test.x, test.y, f),
  };
}

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const s = hesapla(girdi);
  const kume = (on: string, k: { x: number[]; y: number[] }, renk: string): StatePatch =>
    Object.fromEntries(k.x.map((a, i) => [`nokta-${on}${i}`, { x: a, y: k.y[i] ?? 0, renk }]));
  const hatalar = (on: string, k: { x: number[]; y: number[] }, renk: string): StatePatch =>
    Object.fromEntries(k.x.map((a, i) => [`parca-e${on}${i}`, { x0: a, y0: k.y[i] ?? 0, x: a, y: s.f(a), renk }]));
  const temizle = (on: string, n: number): StatePatch => Object.fromEntries(Array.from({ length: n }, (_, i) => [`parca-e${on}${i}`, null]));
  const deger = { w: s.w, b: s.b, egitim: s.eMse, dogrulama: s.dMse, test: s.tMse };
  const steps: Step[] = [
    { id: 'tum', duration: 800, patch: { ...kume('', s.egitim, 'murekkep'), ...kume('v', s.dogrulama, 'murekkep'), ...kume('t', s.test, 'murekkep') } },
    { id: 'bol', duration: 800, patch: { ...kume('v', s.dogrulama, 'gol'), ...kume('t', s.test, 'pirinc') } },
    { id: 'egit', duration: 900, patch: { 'cizgi-model': { w: s.w, b: s.b, renk: 'rota', etiket: 'model' } } },
    { id: 'egitim', duration: 800, patch: hatalar('', s.egitim, 'murekkep') },
    { id: 'dogrulama', duration: 800, patch: { ...temizle('', s.egitim.x.length), ...hatalar('v', s.dogrulama, 'gol') } },
    { id: 'test', duration: 800, patch: { ...temizle('v', s.dogrulama.x.length), ...hatalar('t', s.test, 'pirinc') } },
    { id: 'sizinti', duration: 500 },
    { id: 'ozet', duration: 500 },
  ];
  const uyari = s.tMse > 2 * s.eMse && s.tMse > 10 ? 'fark' : undefined;
  return { timeline: { initial: { deger }, steps }, ...(uyari ? { uyari } : {}) };
}

export default konuTanimla({
  unite: 'ornekten-ogrenmek',
  slug: 'egitim-test',
  sira: 9,
  sahne: { tur: 'veri', veri: EKSEN },
  onKosul: ['ornekten-ogrenmek/kayip-fonksiyonu', 'ornekten-ogrenmek/veri'],
  ilgili: ['ornekten-ogrenmek/asiri-ogrenme', 'derin-egitim/erken-durdurma'],
  girdiler: [...veriGirdileri(), ...kumeGirdileri(DOGRULAMA), ...kumeGirdileri(TEST)],
  aletler: [...noktaAletleri, ...kumeAletleri(DOGRULAMA), ...kumeAletleri(TEST)],
  uret,
  defter: {
    hesapla: (g) => {
      const s = hesapla(g);
      return [s.w, s.b, s.eMse, s.dMse, s.tMse];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'import numpy as np',
        '',
        'x = [{x0:t}, {x1:t}, {x2:t}, {x3:t}, {x4:t}, {x5:t}, {x6:t}, {x7:t}]',
        'y = [{y0:t}, {y1:t}, {y2:t}, {y3:t}, {y4:t}, {y5:t}, {y6:t}, {y7:t}]',
        'xd, yd = [{vx0:t}, {vx1:t}, {vx2:t}], [{vy0:t}, {vy1:t}, {vy2:t}]',
        'xt, yt = [{tx0:t}, {tx1:t}, {tx2:t}], [{ty0:t}, {ty1:t}, {ty2:t}]',
        '',
        'def mse(xs, ys, w, b):',
        '    s = sum((c - (w * a + b)) ** 2',
        '            for a, c in zip(xs, ys))',
        '    return s / len(xs)',
        '',
        'w, b = np.polyfit(x, y, 1)',
        'print(mse(x, y, w, b))',
        'print(mse(xd, yd, w, b))',
        'print(mse(xt, yt, w, b))',
      ],
      isaret: { tum: [3, 4, 5, 6], bol: [5, 6], egit: [13], egitim: [8, 9, 10, 11, 14], dogrulama: [15], test: [16], sizinti: [13, 16], ozet: [13, 14, 15, 16] },
    },
    kutuphane: {
      kutuphane: 'scikit-learn',
      satirlar: [
        'from sklearn.model_selection import \\',
        '    train_test_split',
        'from sklearn.linear_model import \\',
        '    LinearRegression',
        '',
        'X_eg, X_te, y_eg, y_te = \\',
        '    train_test_split(X, y,',
        '        test_size=0.2, random_state=0)',
        'model = LinearRegression()',
        'model.fit(X_eg, y_eg)',
        'print(model.score(X_te, y_te))',
      ],
      isaret: { tum: [6, 7, 8], bol: [6, 7, 8], egit: [9, 10], egitim: [10], dogrulama: [7, 8], test: [11], sizinti: [11], ozet: [6, 10, 11] },
    },
  },
});
