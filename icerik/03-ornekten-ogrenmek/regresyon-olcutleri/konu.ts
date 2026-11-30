import type { StatePatch, Step } from '@root101/cekirdek';
import { konuTanimla, type Uretim } from '@/lib/konu.ts';
import { EKSEN, enKucukKareler, mae, mse, noktaAletleri, veriGirdileri, veriOf } from '@/lib/veri.ts';

// En küçük kareler doğrusunun dört ölçütü: MAE, MSE, RMSE ve R².
export function hesapla(g: Readonly<Record<string, number>>) {
  const { x, y } = veriOf(g);
  const e = enKucukKareler(x, y);
  const f = (a: number) => e.w * a + e.b;
  const ssRes = x.reduce((t, a, i) => t + ((y[i] ?? 0) - f(a)) ** 2, 0);
  const ssTot = y.reduce((t, v) => t + (v - e.yOrt) ** 2, 0);
  // Bütün satışlar aynıysa ortalama zaten hatasız tahmin eder; R² tanımsızdır, 0 alınır ve uyarılır.
  const sabit = ssTot < 1e-9;
  const m = mse(x, y, f);
  return { x, y, ...e, f, mae: mae(x, y, f), mse: m, rmse: Math.sqrt(m), ssRes, ssTot, sabit, r2: sabit ? 0 : 1 - ssRes / ssTot };
}

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const s = hesapla(girdi);
  const noktalar: StatePatch = Object.fromEntries(s.x.map((a, i) => [`nokta-${i}`, { x: a, y: s.y[i] ?? 0 }]));
  const hatalar = (on: string, hedef: (a: number) => number, renk: string, opacity = 1): StatePatch =>
    Object.fromEntries(s.x.map((a, i) => [`parca-${on}${i}`, { x0: a, y0: s.y[i] ?? 0, x: a, y: hedef(a), renk, opacity }]));
  const kareler = (acik: boolean): StatePatch =>
    Object.fromEntries(s.x.map((a, i) => [`kare-${i}`, acik ? { x: a, y0: s.y[i] ?? 0, y: s.f(a), renk: 'rota' } : null]));
  const deger = { mae: s.mae, mse: s.mse, rmse: s.rmse, r2: s.r2 };
  const hesap = { ssRes: s.ssRes, ssTot: s.ssTot, yOrt: s.yOrt };
  const steps: Step[] = [
    { id: 'model', duration: 800, patch: { ...noktalar, 'cizgi-model': { w: s.w, b: s.b, renk: 'rota', etiket: 'model' }, ...hatalar('e', s.f, 'rota') } },
    { id: 'mae', duration: 500 },
    { id: 'mse', duration: 900, patch: kareler(true) },
    { id: 'rmse', duration: 700, patch: kareler(false) },
    {
      id: 'taban',
      duration: 900,
      patch: { 'cizgi-ort': { w: 0, b: s.yOrt, renk: 'gol', kesik: 1, etiket: 'ort' }, ...hatalar('e', s.f, 'rota', 0.3), ...hatalar('o', () => s.yOrt, 'gol') },
    },
    { id: 'r2', duration: 700 },
    { id: 'aykiri', duration: 500, patch: { ...hatalar('o', () => s.yOrt, 'gol', 0), ...hatalar('e', s.f, 'rota') } },
    { id: 'ozet', duration: 500 },
  ];
  return { timeline: { initial: { deger, hesap }, steps }, ...(s.sabit ? { uyari: 'sabit' } : {}) };
}

export default konuTanimla({
  unite: 'ornekten-ogrenmek',
  slug: 'regresyon-olcutleri',
  sira: 11,
  sahne: { tur: 'veri', veri: EKSEN },
  onKosul: ['ornekten-ogrenmek/kayip-fonksiyonu', 'ornekten-ogrenmek/egitim-test'],
  ilgili: ['siniflandirma/karisiklik-matrisi', 'siniflandirma/roc'],
  girdiler: veriGirdileri(),
  aletler: noktaAletleri,
  uret,
  defter: {
    hesapla: (g) => {
      const s = hesapla(g);
      return [s.mae, s.mse, s.rmse, s.r2];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'def olcutler(y, t):',
        '    n = len(y)',
        '    e = [a - b for a, b in zip(y, t)]',
        '    mae = sum(abs(v) for v in e) / n',
        '    mse = sum(v * v for v in e) / n',
        '    ort = sum(y) / n',
        '    s = sum((a - ort) ** 2 for a in y)',
        '    r2 = 1 - mse * n / s',
        '    return mae, mse, mse ** 0.5, r2',
      ],
      isaret: { model: [1, 3], mae: [4], mse: [5], rmse: [9], taban: [6, 7], r2: [8], aykiri: [4, 5], ozet: [9] },
    },
    kutuphane: {
      kutuphane: 'scikit-learn',
      satirlar: [
        'from sklearn import metrics as m',
        '',
        'mae = m.mean_absolute_error(y, t)',
        'mse = m.mean_squared_error(y, t)',
        'rmse = mse ** 0.5',
        'r2 = m.r2_score(y, t)',
        'print(mae, mse, rmse, r2)',
      ],
      isaret: { model: [1], mae: [3], mse: [4], rmse: [5], taban: [6], r2: [6], aykiri: [3, 4], ozet: [7] },
    },
  },
});
