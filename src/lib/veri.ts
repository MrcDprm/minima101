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

// Aynı dondurmacının başka günleri. Doğrulama ve test günleri eğitimde kullanılmaz; modelin görmediği günlerde
// ne kadar yanıldığını ölçmek içindir. Girdileri vx0, vy0 … ve tx0, ty0 …; noktaları nokta-v0 … ve nokta-t0 ….
export interface Kume {
  readonly on: string;
  readonly x: readonly number[];
  readonly y: readonly number[];
}
export const DOGRULAMA: Kume = { on: 'v', x: [16, 25, 31], y: [30, 44, 52] };
export const TEST: Kume = { on: 't', x: [13, 22, 28], y: [27, 38, 49] };

export const kumeGirdileri = (k: Kume): Girdi[] => [
  ...k.x.map((v, i) => ({ id: `${k.on}x${i}`, min: SINIR.xMin, max: SINIR.xMax, adim: 1, varsayilan: v, gizli: true })),
  ...k.y.map((v, i) => ({ id: `${k.on}y${i}`, min: SINIR.yMin, max: SINIR.yMax, adim: 1, varsayilan: v, gizli: true })),
];

export function kumeOf(k: Kume, g: Readonly<Record<string, number>>): { x: number[]; y: number[] } {
  return { x: k.x.map((v, i) => g[`${k.on}x${i}`] ?? v), y: k.y.map((v, i) => g[`${k.on}y${i}`] ?? v) };
}

export const kumeAletleri = (k: Kume): Alet[] =>
  k.x.map((_, i) => ({
    id: `nokta-${k.on}${i}`,
    girdiler: [`${k.on}x${i}`, `${k.on}y${i}`],
    yon: 'xy' as const,
    yer: (g, frame) => {
      const e = frame[`nokta-${k.on}${i}`];
      const { x, y } = kumeOf(k, g);
      if (typeof e?.['x'] !== 'number' || typeof e['y'] !== 'number' || !esitMi(e['x'], x[i]!) || !esitMi(e['y'], y[i]!)) return null;
      return { x: e['x'], y: e['y'] };
    },
    tasi: (n) => ({ [`${k.on}x${i}`]: n.x, [`${k.on}y${i}`]: n.y }),
  }));

// Polinom uydurma. Sıcaklık t = (x − 22) / 10 biçiminde ölçeklenir; yoksa x⁷ gibi kuvvetler çok büyür ve hesap
// bozulur. Köşegene çok küçük bir sayı eklenir; aynı sıcaklıkta iki gün olsa ya da bir özellik hiç değişmese
// bile denklem çözülebilir kalır, sonuç ise fark edilmeyecek kadar az değişir.
// Python defteri aynı işlemleri aynı sırayla yapar, sayılar birebir tutar.
export const POLINOM = { merkez: 22, olcek: 10, sirt: 1e-9 } as const;

// Normal denklemler: (Xᵀ X) β = Xᵀ y. Her satır bir örneğin özellikleridir, ilk sütun genelde 1. Denklem kısmi
// pivotlu Gauss eleme ile çözülür.
export function normalDenklem(satirlar: readonly (readonly number[])[], y: readonly number[]): number[] {
  const m = satirlar[0]?.length ?? 0;
  const A = Array.from({ length: m }, () => new Array<number>(m + 1).fill(0));
  satirlar.forEach((p, i) => {
    for (let r = 0; r < m; r++) {
      for (let c = 0; c < m; c++) A[r]![c]! += p[r]! * p[c]!;
      A[r]![m]! += p[r]! * (y[i] ?? 0);
    }
  });
  for (let r = 0; r < m; r++) A[r]![r]! += POLINOM.sirt;
  for (let s = 0; s < m; s++) {
    let pivot = s;
    for (let r = s + 1; r < m; r++) if (Math.abs(A[r]![s]!) > Math.abs(A[pivot]![s]!)) pivot = r;
    [A[s], A[pivot]] = [A[pivot]!, A[s]!];
    for (let r = s + 1; r < m; r++) {
      const f = A[r]![s]! / A[s]![s]!;
      for (let c = s; c <= m; c++) A[r]![c]! -= f * A[s]![c]!;
    }
  }
  const c = new Array<number>(m).fill(0);
  for (let r = m - 1; r >= 0; r--) {
    let toplam = A[r]![m]!;
    for (let k = r + 1; k < m; k++) toplam -= A[r]![k]! * c[k]!;
    c[r] = toplam / A[r]![r]!;
  }
  return c;
}

export function polinomUydur(x: readonly number[], y: readonly number[], derece: number): number[] {
  const satirlar = x.map((a) => {
    const t = (a - POLINOM.merkez) / POLINOM.olcek;
    const p = [1];
    for (let k = 1; k <= derece; k++) p.push(p[k - 1]! * t);
    return p;
  });
  return normalDenklem(satirlar, y);
}

export const polinomDegeri = (c: readonly number[], x: number): number => {
  const t = (x - POLINOM.merkez) / POLINOM.olcek;
  return c.reduceRight((s, k) => s * t + k, 0);
};

// Eğrinin sahne yaması: katsayılar ve ölçek.
export const egriYamasi = (c: readonly number[], renk: string) => ({
  n: c.length,
  merkez: POLINOM.merkez,
  olcek: POLINOM.olcek,
  renk,
  ...Object.fromEntries(c.map((k, i) => [`c${i}`, k])),
});
