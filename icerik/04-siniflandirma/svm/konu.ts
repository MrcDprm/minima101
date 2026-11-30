import type { StatePatch, Step } from '@root101/cekirdek';
import { konuTanimla, type Uretim } from '@/lib/konu.ts';
import { EKSEN2, gunAletleri, gunGirdileri, gunlerOf, gunYamasi, sorguAleti, sorguGirdileri, svmCizgisi, svmPuan, svmUydur, zeminOf } from '@/lib/siniflandirma.ts';

// Marj içinde ya da yanlış taraftaki günler: y · puan bundan küçükse destek vektörü sayılır. Pegasos yaklaşık
// çözdüğü için tam 1 yerine küçük bir pay bırakılır.
export const DESTEK_PAY = 1.05;

export function hesapla(g: Readonly<Record<string, number>>) {
  const d = gunlerOf(g);
  const C = g['C'] ?? 1;
  const [qx, qy] = [g['qx'] ?? 26, g['qy'] ?? 6];
  const m = svmUydur(d, C);
  const marjlar = d.x.map((x, i) => (d.s[i] === 1 ? 1 : -1) * svmPuan(m, x, d.y[i] ?? 0));
  const destek = marjlar.map((v, i) => (v <= DESTEK_PAY ? i : -1)).filter((i) => i >= 0);
  const ihlal = marjlar.filter((v) => v < 0).length;
  const puan = svmPuan(m, qx, qy);
  return { d, C, qx, qy, m, destek, ihlal, puan, sinif: puan >= 0 ? 1 : 0 };
}

// Puanı k olan çizgi: eğik bir doğru ya da dikey bir parça.
function cizgi(id: string, c: ReturnType<typeof svmCizgisi>, renk: string, kesik: number): StatePatch {
  if ('x' in c) return { [`parca-${id}`]: { x0: c.x, y0: EKSEN2.yMin, x: c.x, y: EKSEN2.yMax, renk, kesik, kalin: kesik ? 0 : 1 } };
  return { [`cizgi-${id}`]: { w: c.w, b: c.b, renk, kesik } };
}

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const h = hesapla(girdi);
  const halkalar: StatePatch = Object.fromEntries(
    h.destek.map((i) => [`elips-d${i}`, { x: h.d.x[i] ?? 0, y: h.d.y[i] ?? 0, rx: 1.05, ry: 0.9, renk: 'pirinc' }]),
  );
  const deger = { C: h.C, destek: h.destek.length, ihlal: h.ihlal };
  const hesap = { qx: h.qx, qy: h.qy, puan: h.puan };
  const steps: Step[] = [
    { id: 'gunler', duration: 800, patch: gunYamasi(h.d) },
    { id: 'sinir', duration: 900, patch: cizgi('sinir', svmCizgisi(h.m, 0), 'murekkep', 0) },
    { id: 'marj', duration: 900, patch: { ...cizgi('ust', svmCizgisi(h.m, 1), 'rota', 1), ...cizgi('alt', svmCizgisi(h.m, -1), 'gol', 1) } },
    { id: 'destek', duration: 800, patch: halkalar },
    { id: 'yumusak', duration: 600, patch: { zemin: zeminOf(EKSEN2, (x, y) => (svmPuan(h.m, x, y) >= 0 ? 1 : 0)) } },
    { id: h.sinif === 1 ? 'sorgu-bir' : 'sorgu-sifir', duration: 800, patch: { 'nokta-sorgu': { x: h.qx, y: h.qy, renk: h.sinif === 1 ? 'rota' : 'gol', sekil: h.sinif === 1 ? 'daire' : 'kare' } } },
    { id: 'c-etkisi', duration: 500 },
    { id: 'ozet', duration: 500 },
  ];
  return { timeline: { initial: { deger, hesap }, steps } };
}

export default konuTanimla({
  unite: 'siniflandirma',
  slug: 'svm',
  sira: 7,
  sahne: { tur: 'veri', veri: EKSEN2 },
  onKosul: ['siniflandirma/lojistik-regresyon', 'matematik/nokta-carpim'],
  ilgili: ['siniflandirma/kernel', 'siniflandirma/topluluk'],
  girdiler: [{ id: 'C', min: 0.1, max: 10, adim: 0.1, varsayilan: 1 }, ...sorguGirdileri(), ...gunGirdileri()],
  aletler: [sorguAleti(), ...gunAletleri()],
  uret,
  defter: {
    hesapla: (g) => {
      const h = hesapla(g);
      return [h.m.w1, h.m.w2, h.m.b, h.destek.length, h.ihlal, h.sinif];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'from operator import mul',
        '',
        'def adim_at(w, z, y, lam, eta):',
        '    n = len(z)',
        '    g = [lam * v for v in w]',
        '    for zi, yi in zip(z, y):',
        '        f = sum(map(mul, w, zi))',
        '        if yi * f < 1:',
        '            for k in range(3):',
        '                g[k] -= yi * zi[k] / n',
        '    return [v - eta * gk',
        '            for v, gk in zip(w, g)]',
        '',
        'def pegasos(z, y, C, adim=4000):',
        '    lam = 1 / (len(z) * C)',
        '    w = [0.0, 0.0, 0.0]',
        '    for t in range(1, adim + 1):',
        '        w = adim_at(w, z, y, lam,',
        '                    1 / (lam * t))',
        '    return w',
      ],
      isaret: { gunler: [14], sinir: [20], marj: [8], destek: [8, 9, 10], yumusak: [15, 8], 'sorgu-bir': [7], 'sorgu-sifir': [7], 'c-etkisi': [15], ozet: [17, 18, 19] },
    },
    kutuphane: {
      kutuphane: 'scikit-learn',
      satirlar: [
        'from sklearn.svm import SVC',
        '',
        "model = SVC(kernel='linear', C={C})",
        'model.fit(X, s)',
        'print(len(model.support_))',
        'print(model.predict([[{qx}, {qy}]]))',
      ],
      isaret: { gunler: [4], sinir: [4], marj: [4], destek: [5], yumusak: [3], 'sorgu-bir': [6], 'sorgu-sifir': [6], 'c-etkisi': [3], ozet: [3, 4, 5] },
    },
  },
});
