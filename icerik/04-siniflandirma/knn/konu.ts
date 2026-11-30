import type { StatePatch, Step } from '@root101/cekirdek';
import { konuTanimla, type Uretim } from '@/lib/konu.ts';
import { EKSEN2, gunAletleri, gunGirdileri, gunlerOf, gunYamasi, knnSinif, M, sorguAleti, sorguGirdileri, zeminOf } from '@/lib/siniflandirma.ts';

export function hesapla(g: Readonly<Record<string, number>>) {
  const d = gunlerOf(g);
  const k = Math.min(M, Math.max(1, Math.round(g['k'] ?? 3)));
  const [qx, qy] = [g['qx'] ?? 26, g['qy'] ?? 6];
  const sonuc = knnSinif(d, qx, qy, k);
  const son = sonuc.komsu[sonuc.komsu.length - 1] ?? 0;
  const uzak = Math.hypot((d.x[son] ?? 0) - qx, (d.y[son] ?? 0) - qy);
  return { d, k, qx, qy, ...sonuc, uzak };
}

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const h = hesapla(girdi);
  const sorgu = (renk: string, bos: number) => ({ 'nokta-sorgu': { x: h.qx, y: h.qy, renk, bos, sekil: h.sinif === 1 || bos ? 'daire' : 'kare' } });
  const cizgiler: StatePatch = Object.fromEntries(
    h.komsu.map((i) => [`parca-n${i}`, { x0: h.qx, y0: h.qy, x: h.d.x[i] ?? 0, y: h.d.y[i] ?? 0, renk: h.d.s[i] === 1 ? 'rota' : 'gol' }]),
  );
  const zemin = (k: number) => ({ zemin: zeminOf(EKSEN2, (x, y) => knnSinif(h.d, x, y, k).sinif) });
  const deger = { k: h.k, oy: h.oy, sinif: h.sinif };
  const hesap = { qx: h.qx, qy: h.qy, uzak: h.uzak, karsi: h.k - h.oy };
  const steps: Step[] = [
    { id: 'gunler', duration: 800, patch: gunYamasi(h.d) },
    { id: 'sorgu', duration: 700, patch: sorgu('murekkep', 1) },
    { id: 'komsular', duration: 900, patch: cizgiler },
    { id: h.sinif === 1 ? 'oy-bir' : 'oy-sifir', duration: 700, patch: sorgu(h.sinif === 1 ? 'rota' : 'gol', 0) },
    { id: 'k1', duration: 900, patch: zemin(1) },
    { id: 'bolge', duration: 900, patch: zemin(h.k) },
    { id: 'olcek', duration: 500 },
    { id: 'ozet', duration: 500 },
  ];
  return { timeline: { initial: { deger, hesap }, steps }, ...(h.k % 2 === 0 ? { uyari: 'cift' } : {}) };
}

export default konuTanimla({
  unite: 'siniflandirma',
  slug: 'knn',
  sira: 3,
  sahne: { tur: 'veri', veri: EKSEN2 },
  onKosul: ['siniflandirma/lojistik-regresyon', 'matematik/vektor'],
  ilgili: ['siniflandirma/naive-bayes', 'etiketsiz/k-means'],
  girdiler: [{ id: 'k', min: 1, max: M, adim: 1, varsayilan: 3 }, ...sorguGirdileri(), ...gunGirdileri()],
  aletler: [sorguAleti(), ...gunAletleri()],
  uret,
  defter: {
    hesapla: (g) => {
      const h = hesapla(g);
      return [h.sinif, h.oy, ...h.komsu];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'def knn(gunler, q, k):',
        '    def uzak(g):',
        '        return ((g[0] - q[0]) ** 2',
        '                + (g[1] - q[1]) ** 2)',
        '    yakin = sorted(gunler, key=uzak)',
        '    yakin = yakin[:k]',
        '    oy = sum(g[2] for g in yakin)',
        '    if 2 * oy != k:',
        '        return int(2 * oy > k)',
        '    return yakin[0][2]',
        '',
        'print(knn(gunler, ({qx}, {qy}), {k:t}))',
      ],
      isaret: { gunler: [1], sorgu: [12], komsular: [2, 3, 4, 5, 6], 'oy-bir': [7, 8, 9, 10], 'oy-sifir': [7, 8, 9, 10], k1: [6], bolge: [6, 7], olcek: [3, 4], ozet: [6, 7] },
    },
    kutuphane: {
      kutuphane: 'scikit-learn',
      satirlar: [
        'from sklearn.neighbors import \\',
        '    KNeighborsClassifier',
        '',
        'model = KNeighborsClassifier(',
        '    n_neighbors={k:t})',
        'model.fit(X, s)',
        'print(model.predict([[{qx}, {qy}]]))',
      ],
      isaret: { gunler: [6], sorgu: [7], komsular: [4, 5], 'oy-bir': [7], 'oy-sifir': [7], k1: [5], bolge: [5, 6], olcek: [6], ozet: [6, 7] },
    },
  },
});
