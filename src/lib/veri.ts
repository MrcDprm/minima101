import { geriX, geriY, olcekOf, TABLO } from '@/components/sahneler/VeriSahnesi.tsx';
import { esitMi, type Alet, type Girdi, type VeriTanimi } from './konu.ts';

// 3. ünitenin ortak örneği: bir dondurmacının sekiz günü. x o günün sıcaklığı, derece; y satılan dondurma sayısı.
// Noktalar sahnede sürüklenerek, tablo hücreleri tıklanarak değişir; girdiler x0 … x7 ve y0 … y7.
export const DONDURMA = {
  x: [12, 15, 18, 20, 23, 26, 29, 32],
  y: [25, 26, 35, 33, 42, 48, 48, 56],
} as const;
export const N = DONDURMA.x.length;
export const SINIR = { xMin: 8, xMax: 34, yMin: 10, yMax: 64 } as const;
// Kayıp göstergesinin dolu olduğu değer; kayıp bundan büyükse gösterge tam dolar, sayı yine yazılır.
export const METRE_UST = 100;

// Ünitenin grafik eksenleri: sıfırdan başlar, böylece doğrunun y eksenini kestiği yer, yani b, görünür.
export const EKSEN: VeriTanimi = { xMin: 0, xMax: 36, yMin: 0, yMax: 70, xAdim: 5, yAdim: 10 };

export const xId = (i: number) => `x${i}`;
export const yId = (i: number) => `y${i}`;

export const veriGirdileri = (): Girdi[] => [
  ...DONDURMA.x.map((v, i) => ({ id: xId(i), min: SINIR.xMin, max: SINIR.xMax, adim: 1, varsayilan: v, gizli: true })),
  ...DONDURMA.y.map((v, i) => ({ id: yId(i), min: SINIR.yMin, max: SINIR.yMax, adim: 1, varsayilan: v, gizli: true })),
];

// Girdilerden örnekler; verilmeyen değer, örneğin defterin örneklerinde, dondurmacının verisinden gelir.
export function veriOf(g: Readonly<Record<string, number>>): { x: number[]; y: number[] } {
  return {
    x: DONDURMA.x.map((v, i) => g[xId(i)] ?? v),
    y: DONDURMA.y.map((v, i) => g[yId(i)] ?? v),
  };
}

const ortalama = (a: readonly number[]) => a.reduce((t, v) => t + v, 0) / a.length;

// En küçük kareler: hataların kareleri toplamını en küçük yapan doğru. Bütün x'ler aynıysa eğim tanımsızdır;
// o zaman doğru yatay alınır, yani her gün için ortalama satış, ve tekil işaretlenir.
export function enKucukKareler(x: readonly number[], y: readonly number[]) {
  const xOrt = ortalama(x);
  const yOrt = ortalama(y);
  const sxy = x.reduce((t, a, i) => t + (a - xOrt) * ((y[i] ?? 0) - yOrt), 0);
  const sxx = x.reduce((t, a) => t + (a - xOrt) ** 2, 0);
  const tekil = sxx < 1e-9;
  const w = tekil ? 0 : sxy / sxx;
  return { w, b: yOrt - w * xOrt, xOrt, yOrt, sxy, sxx, tekil };
}

// Ortalama kare hata ve ortalama mutlak hata, verilen bir tahmin fonksiyonu için.
export const mse = (x: readonly number[], y: readonly number[], f: (x: number) => number) => ortalama(x.map((a, i) => ((y[i] ?? 0) - f(a)) ** 2));
export const mae = (x: readonly number[], y: readonly number[], f: (x: number) => number) => ortalama(x.map((a, i) => Math.abs((y[i] ?? 0) - f(a))));

// Örnek noktaları: nokta-i çizilmişken ve girdinin yerindeyken tutulup sürüklenir.
export const noktaAletleri: readonly Alet[] = DONDURMA.x.map((_, i) => ({
  id: `nokta-${i}`,
  girdiler: [xId(i), yId(i)],
  yon: 'xy' as const,
  yer: (g, frame) => {
    const e = frame[`nokta-${i}`];
    const { x, y } = veriOf(g);
    if (typeof e?.['x'] !== 'number' || typeof e['y'] !== 'number' || !esitMi(e['x'], x[i]!) || !esitMi(e['y'], y[i]!)) return null;
    return { x: e['x'], y: e['y'] };
  },
  tasi: (n) => ({ [xId(i)]: n.x, [yId(i)]: n.y }),
}));

// Doğrunun iki tutamacı: b, doğrunun y eksenini kestiği nokta, yukarı aşağı çekilir; w, doğrunun sağ ucundaki
// nokta, çekildikçe doğru (0, b) çevresinde döner. Sağ uç, doğru grafiğin tepesinden çıkıyorsa tepeye yakın durur.
export function dogruAletleri(nesne: string, wId = 'w', bId = 'b'): Alet[] {
  const sagX = (w: number, b: number) => (w > 1e-9 ? Math.min(35, (EKSEN.yMax * 0.94 - b) / w) : 35);
  return [
    {
      id: 'b',
      girdiler: [bId],
      yon: 'y',
      yer: (g, frame) => (frame[nesne] ? { x: 0, y: g[bId] ?? 0 } : null),
      tasi: (n) => ({ [bId]: n.y }),
    },
    {
      id: 'w',
      girdiler: [wId],
      yon: 'xy',
      yer: (g, frame) => {
        if (!frame[nesne]) return null;
        const [w, b] = [g[wId] ?? 0, g[bId] ?? 0];
        const x = sagX(w, b);
        return x > 2 ? { x, y: w * x + b } : null;
      },
      tasi: (n, g) => ({ [wId]: n.x > 1e-6 ? (n.y - (g[bId] ?? 0)) / n.x : 0 }),
    },
  ];
}

// Tablonun hücreleri: tıklanınca değeri sağ panelde açılır. Tablo sahne pikseliyle çizilir; tutamacın yeri
// veri birimine çevrilerek verilir.
export function tabloAletleri(v: VeriTanimi): Alet[] {
  const o = olcekOf(v);
  const birimX = (v.xMax - v.xMin) / o.alan.genislik;
  const birimY = (v.yMax - v.yMin) / o.alan.yukseklik;
  return DONDURMA.x.flatMap((_, i) =>
    ([0, 1] as const).map((j) => ({
      id: `hucre-${i}-${j}`,
      girdiler: [j === 0 ? xId(i) : yId(i)],
      yon: 'yok' as const,
      yer: (g, frame) => {
        const s = frame[`satir-${i}`];
        const deger = j === 0 ? veriOf(g).x[i] : veriOf(g).y[i];
        if (!frame['tablo'] || typeof s?.[j === 0 ? 'x' : 'y'] !== 'number' || s['bos'] === 1 || !esitMi(s[j === 0 ? 'x' : 'y'] as number, deger!)) return null;
        const px = TABLO.x + j * TABLO.sutun[0] + TABLO.sutun[j] / 2;
        const py = TABLO.y + i * TABLO.satir + TABLO.satir / 2;
        return { x: geriX(o, px), y: geriY(o, py), genislik: (TABLO.sutun[j] - 6) * birimX, yukseklik: (TABLO.satir - 2) * birimY };
      },
      tasi: () => ({}),
    })),
  );
}
