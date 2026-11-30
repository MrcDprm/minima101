import type { StatePatch, Step } from '@root101/cekirdek';
import { esitMi, konuTanimla, type Alet, type Girdi, type Uretim, type VeriTanimi } from '@/lib/konu.ts';
import { ILIK, kxId, SINIR2, zEsigi } from '@/lib/siniflandirma.ts';

// Yatay eksen sıcaklık, dikey eksen kaldırılmış özellik z = (x − m)².
export const EKSEN_K: VeriTanimi = { xMin: 8, xMax: 40, yMin: 0, yMax: 260, xAdim: 4, yAdim: 50 };

export function hesapla(g: Readonly<Record<string, number>>) {
  const x = ILIK.x.map((v, i) => g[kxId(i)] ?? v);
  const s = [...ILIK.s];
  const m = g['m'] ?? 24;
  const z = x.map((v) => (v - m) ** 2);
  const ayir = zEsigi(z, s);
  // Tek eşikle en iyi ayrım: iki yön de denenir, eşiğin altı tükenir ya da tükenmez.
  const tekHata = Math.min(zEsigi(x, s).hata, zEsigi(x, s.map((v) => 1 - v)).hata);
  const yari = ayir.esik > 0 ? Math.sqrt(ayir.esik) : 0;
  return { x, s, m, z, esik: ayir.esik, hata: ayir.hata, tekHata, sol: m - yari, sag: m + yari };
}

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const h = hesapla(girdi);
  const noktalar = (kaldir: boolean): StatePatch =>
    Object.fromEntries(
      h.x.map((v, i) => [`nokta-k${i}`, { x: v, y: kaldir ? (h.z[i] ?? 0) : 0, renk: h.s[i] === 1 ? 'rota' : 'gol', sekil: h.s[i] === 1 ? 'daire' : 'kare' }]),
    );
  const dikey = (id: string, x: number): StatePatch => ({ [`parca-${id}`]: { x0: x, y0: EKSEN_K.yMin, x, y: Math.min(EKSEN_K.yMax, h.esik), renk: 'rota', kesik: 1 } });
  const deger = { m: h.m, esik: h.esik, hata: h.hata };
  const hesap = { tekHata: h.tekHata, sol: h.sol, sag: h.sag };
  const steps: Step[] = [
    { id: 'veri', duration: 800, patch: noktalar(false) },
    { id: 'ayrilmaz', duration: 500 },
    { id: 'kaldir', duration: 1200, patch: { ...noktalar(true), 'egri-z': { n: 3, merkez: h.m, olcek: 1, c0: 0, c1: 0, c2: 1, renk: 'soluk' } } },
    { id: 'ayir', duration: 900, patch: { 'parca-esik': { x0: EKSEN_K.xMin, y0: h.esik, x: EKSEN_K.xMax, y: h.esik, renk: 'murekkep', kesik: 0, kalin: 1 } } },
    { id: h.esik > 0 ? 'geri' : 'geri-yok', duration: 900, patch: h.esik > 0 ? { ...dikey('sol', h.sol), ...dikey('sag', h.sag) } : {} },
    { id: 'cekirdek', duration: 500 },
    { id: 'rbf', duration: 500 },
    { id: 'ozet', duration: 500 },
  ];
  return { timeline: { initial: { deger, hesap }, steps }, ...(h.hata > 0 ? { uyari: 'hatali' } : {}) };
}

// Günler yalnızca yatayda kayar; kaldırılmış adımlarda parabolün üstünde kalırlar. Parabolün tepesi, m, yatayda kayar.
const aletler: Alet[] = [
  {
    id: 'm',
    girdiler: ['m'],
    yon: 'x',
    yer: (g, f) => (f['egri-z'] ? { x: g['m'] ?? 24, y: 0 } : null),
    tasi: (n) => ({ m: n.x }),
  },
  ...ILIK.x.map(
    (_, i): Alet => ({
      id: `nokta-k${i}`,
      girdiler: [kxId(i)],
      yon: 'x',
      yer: (g, f) => {
        const e = f[`nokta-k${i}`];
        const h = hesapla(g);
        if (typeof e?.['x'] !== 'number' || typeof e['y'] !== 'number' || !esitMi(e['x'], h.x[i]!)) return null;
        if (!esitMi(e['y'], 0) && !esitMi(e['y'], h.z[i]!)) return null;
        return { x: e['x'], y: e['y'] };
      },
      tasi: (n) => ({ [kxId(i)]: n.x }),
    }),
  ),
];

export default konuTanimla({
  unite: 'siniflandirma',
  slug: 'kernel',
  sira: 8,
  sahne: { tur: 'veri', veri: EKSEN_K },
  onKosul: ['siniflandirma/svm'],
  ilgili: ['sinir-agi/gizli-katman', 'etiketsiz/pca'],
  girdiler: [
    { id: 'm', min: 16, max: 32, adim: 0.5, varsayilan: 24 },
    ...ILIK.x.map((v, i): Girdi => ({ id: kxId(i), min: SINIR2.xMin, max: 39, adim: 1, varsayilan: v, gizli: true })),
  ],
  aletler,
  uret,
  defter: {
    hesapla: (g) => {
      const h = hesapla(g);
      return [h.esik, h.hata, h.tekHata];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'x = [{kx0:t}, {kx1:t}, {kx2:t}, {kx3:t}, {kx4:t}, {kx5:t},',
        '     {kx6:t}, {kx7:t}, {kx8:t}, {kx9:t}, {kx10:t}, {kx11:t}]',
        's = [0, 0, 0, 1, 1, 1,',
        '     1, 1, 1, 0, 0, 0]',
        'm = {m}',
        'z = [(v - m) ** 2 for v in x]',
        '',
        'def kernel(a, b):',
        '    return ((a - m) * (b - m)) ** 2',
        '',
        '# z eksenindeki eşik iki sıcaklık',
        '# eşiğine döner: m ± √eşik',
      ],
      isaret: { veri: [1, 2, 3, 4], ayrilmaz: [1, 3, 4], kaldir: [5, 6], ayir: [6], geri: [11, 12], 'geri-yok': [11, 12], cekirdek: [8, 9], rbf: [8, 9], ozet: [6, 8, 9] },
    },
    kutuphane: {
      kutuphane: 'scikit-learn',
      satirlar: [
        'from sklearn.svm import SVC',
        '',
        "model = SVC(kernel='rbf', C=10)",
        'model.fit([[v] for v in x], s)',
        'print(model.predict([[24], [38]]))',
      ],
      isaret: { veri: [4], ayrilmaz: [4], kaldir: [3], ayir: [4], geri: [5], 'geri-yok': [5], cekirdek: [3], rbf: [3], ozet: [3, 4, 5] },
    },
  },
});
