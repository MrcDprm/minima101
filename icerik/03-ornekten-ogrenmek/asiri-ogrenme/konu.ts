import type { StatePatch, Step } from '@root101/cekirdek';
import { konuTanimla, type Uretim } from '@/lib/konu.ts';
import { DOGRULAMA, EKSEN, egriYamasi, kumeAletleri, kumeGirdileri, kumeOf, mse, noktaAletleri, polinomDegeri, polinomUydur, veriGirdileri, veriOf } from '@/lib/veri.ts';

// Model polinom: derecesi 0 ise yatay bir çizgi, 1 ise doğru, 7 ise sekiz eğitim gününün hepsinden geçen eğri.
export const EN_BUYUK = 7;

export function hesapla(g: Readonly<Record<string, number>>) {
  const egitim = veriOf(g);
  const dogrulama = kumeOf(DOGRULAMA, g);
  const d = Math.min(EN_BUYUK, Math.max(0, Math.round(g['d'] ?? 2)));
  const sonuc = (derece: number) => {
    const c = polinomUydur(egitim.x, egitim.y, derece);
    const f = (a: number) => polinomDegeri(c, a);
    return { c, egitim: mse(egitim.x, egitim.y, f), dogrulama: mse(dogrulama.x, dogrulama.y, f) };
  };
  const hepsi = Array.from({ length: EN_BUYUK + 1 }, (_, k) => sonuc(k));
  // Doğrulama hatası en küçük olan derece; eşitlikte küçük olan.
  const enIyi = hepsi.reduce((m, s, k) => (s.dogrulama < (hepsi[m]?.dogrulama ?? Infinity) - 1e-9 ? k : m), 0);
  return { egitim, dogrulama, d, hepsi, enIyi };
}

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const s = hesapla(girdi);
  const kume = (on: string, k: { x: number[]; y: number[] }, renk: string): StatePatch =>
    Object.fromEntries(k.x.map((a, i) => [`nokta-${on}${i}`, { x: a, y: k.y[i] ?? 0, renk }]));
  const sec = (k: number) => s.hepsi[k] ?? { c: [0], egitim: 0, dogrulama: 0 };
  const deger = { d: s.d, egitim: sec(s.d).egitim, dogrulama: sec(s.d).dogrulama };
  const hesap = {
    e0: sec(0).egitim,
    v0: sec(0).dogrulama,
    e1: sec(1).egitim,
    v1: sec(1).dogrulama,
    e7: sec(EN_BUYUK).egitim,
    v7: sec(EN_BUYUK).dogrulama,
    enIyi: s.enIyi,
    enIyiV: sec(s.enIyi).dogrulama,
  };
  const steps: Step[] = [
    { id: 'veri', duration: 800, patch: { ...kume('', s.egitim, 'murekkep'), ...kume('v', s.dogrulama, 'gol') } },
    { id: 'eksik', duration: 900, patch: { 'egri-d0': egriYamasi(sec(0).c, 'pirinc') } },
    { id: 'uygun', duration: 900, patch: { 'egri-d0': null, 'egri-d1': egriYamasi(sec(1).c, 'rota') } },
    { id: 'asiri', duration: 900, patch: { 'egri-d1': null, 'egri-d7': egriYamasi(sec(EN_BUYUK).c, 'murekkep') } },
    { id: 'karsilastir', duration: 500 },
    { id: 'senin', duration: 900, patch: { 'egri-d7': null, 'egri-s': egriYamasi(sec(s.d).c, 'rota') } },
    { id: 'secim', duration: 500 },
    { id: 'ozet', duration: 500 },
  ];
  const uyari = s.d >= 5 ? 'asiri' : s.d === 0 ? 'eksik' : undefined;
  return { timeline: { initial: { deger, hesap }, steps }, ...(uyari ? { uyari } : {}) };
}

export default konuTanimla({
  unite: 'ornekten-ogrenmek',
  slug: 'asiri-ogrenme',
  sira: 10,
  sahne: { tur: 'veri', veri: EKSEN },
  onKosul: ['ornekten-ogrenmek/egitim-test', 'ornekten-ogrenmek/cok-degiskenli-regresyon'],
  ilgili: ['derin-egitim/duzenlilestirme', 'derin-egitim/dropout', 'derin-egitim/erken-durdurma'],
  girdiler: [{ id: 'd', min: 0, max: EN_BUYUK, adim: 1, varsayilan: 2 }, ...veriGirdileri(), ...kumeGirdileri(DOGRULAMA)],
  aletler: [...noktaAletleri, ...kumeAletleri(DOGRULAMA)],
  uret,
  defter: {
    hesapla: (g) => {
      const s = hesapla(g);
      return [...s.hepsi.flatMap((k) => [k.egitim, k.dogrulama]), s.enIyi];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'NumPy',
      satirlar: [
        'import numpy as np',
        '',
        'x = np.array([{x0:t}, {x1:t}, {x2:t}, {x3:t},',
        '              {x4:t}, {x5:t}, {x6:t}, {x7:t}])',
        'y = np.array([{y0:t}, {y1:t}, {y2:t}, {y3:t},',
        '              {y4:t}, {y5:t}, {y6:t}, {y7:t}])',
        'xd = np.array([{vx0:t}, {vx1:t}, {vx2:t}])',
        'yd = np.array([{vy0:t}, {vy1:t}, {vy2:t}])',
        't, td = (x - 22) / 10, (xd - 22) / 10',
        'for d in range(8):',
        '    c = np.polyfit(t, y, d)',
        '    p = np.polyval(c, t)',
        '    q = np.polyval(c, td)',
        '    e = np.mean((p - y) ** 2)',
        '    v = np.mean((q - yd) ** 2)',
        '    print(d, e, v)',
      ],
      isaret: { veri: [3, 4, 5, 6, 7, 8], eksik: [10, 11], uygun: [10, 11], asiri: [10, 11, 12], karsilastir: [14, 15, 16], senin: [11], secim: [15, 16], ozet: [10, 11, 12, 13, 14, 15] },
    },
    kutuphane: {
      kutuphane: 'scikit-learn',
      satirlar: [
        'from sklearn.pipeline import \\',
        '    make_pipeline',
        'from sklearn.preprocessing import \\',
        '    PolynomialFeatures',
        'from sklearn.linear_model import \\',
        '    LinearRegression',
        '',
        'model = make_pipeline(',
        '    PolynomialFeatures({d:t}),',
        '    LinearRegression())',
        'model.fit(t.reshape(-1, 1), y)',
        'print(model.score(td.reshape(-1, 1),',
        '                  yd))',
      ],
      isaret: { veri: [11], eksik: [9], uygun: [9], asiri: [9], karsilastir: [12, 13], senin: [8, 9, 10, 11], secim: [12, 13], ozet: [8, 9, 10, 11] },
    },
  },
});
