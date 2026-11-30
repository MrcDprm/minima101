import { esitMi, type Alet, type Girdi, type VeriTanimi } from './konu.ts';
import { tohumluUretec } from './rastgele.ts';

// 4. ünitenin ortak örneği: dondurmacının 16 günü. x o günün sıcaklığı, derece; y güneşli saat sayısı; sınıf 1 ise
// dondurma akşama kadar tükendi, 0 ise tükenmedi. Noktalar sahnede sürüklenir; sınıfları sabittir.
export const GUNLER = {
  x: [24, 27, 29, 31, 26, 33, 22, 28, 14, 17, 19, 21, 16, 25, 12, 23],
  y: [9, 8, 10, 7, 11, 9, 10, 5, 3, 6, 4, 2, 9, 3, 7, 6],
  s: [1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0],
} as const;
export const M = GUNLER.x.length;
export const SINIR2 = { xMin: 9, xMax: 35, yMin: 0.5, yMax: 11.5 } as const;

// İki özellikli grafik: sıcaklık ve güneşli saat. Tek özellikli grafik: sıcaklık ve tükenme olasılığı.
export const EKSEN2: VeriTanimi = { xMin: 8, xMax: 36, yMin: 0, yMax: 12, xAdim: 4, yAdim: 2 };
export const EKSEN_P: VeriTanimi = { xMin: 8, xMax: 36, yMin: 0, yMax: 1, xAdim: 4, yAdim: 0.25 };

export const cxId = (i: number) => `cx${i}`;
export const cyId = (i: number) => `cy${i}`;

export const gunGirdileri = (ikiOzellik = true): Girdi[] => [
  ...GUNLER.x.map((v, i) => ({ id: cxId(i), min: SINIR2.xMin, max: SINIR2.xMax, adim: 1, varsayilan: v, gizli: true })),
  ...(ikiOzellik ? GUNLER.y.map((v, i) => ({ id: cyId(i), min: SINIR2.yMin, max: SINIR2.yMax, adim: 0.5, varsayilan: v, gizli: true })) : []),
];

export interface Gunler {
  readonly x: number[];
  readonly y: number[];
  readonly s: number[];
}

export function gunlerOf(g: Readonly<Record<string, number>>): Gunler {
  return { x: GUNLER.x.map((v, i) => g[cxId(i)] ?? v), y: GUNLER.y.map((v, i) => g[cyId(i)] ?? v), s: [...GUNLER.s] };
}

// Günlerin sahne yaması: tükenen günler kırmızı daire, tükenmeyenler mavi kare. Tek özellikte nokta, sınıfının
// hizasında, 0 ya da 1 yüksekliğinde durur.
export function gunYamasi(d: Gunler, tekOzellik = false, opacity = 1): Record<string, Record<string, number | string>> {
  return Object.fromEntries(
    d.x.map((a, i) => [
      `nokta-c${i}`,
      { x: a, y: tekOzellik ? (d.s[i] ?? 0) : (d.y[i] ?? 0), renk: d.s[i] === 1 ? 'rota' : 'gol', sekil: d.s[i] === 1 ? 'daire' : 'kare', opacity },
    ]),
  );
}

// Günlerin tutamaçları. Tek özellikte günler yalnızca yatayda, sıcaklık ekseninde kayar.
export function gunAletleri(tekOzellik = false): Alet[] {
  return GUNLER.x.map((_, i) => ({
    id: `nokta-c${i}`,
    girdiler: tekOzellik ? [cxId(i)] : [cxId(i), cyId(i)],
    yon: tekOzellik ? ('x' as const) : ('xy' as const),
    yer: (g, frame) => {
      const e = frame[`nokta-c${i}`];
      const d = gunlerOf(g);
      const hedefY = tekOzellik ? (d.s[i] ?? 0) : (d.y[i] ?? 0);
      if (typeof e?.['x'] !== 'number' || typeof e['y'] !== 'number' || !esitMi(e['x'], d.x[i]!) || !esitMi(e['y'], hedefY)) return null;
      return { x: e['x'], y: e['y'] };
    },
    tasi: (n) => (tekOzellik ? { [cxId(i)]: n.x } : { [cxId(i)]: n.x, [cyId(i)]: n.y }),
  }));
}

// Sorgu günü: sınıfı tahmin edilecek yeni gün, sürüklenir.
export const sorguAleti = (nesne = 'nokta-sorgu'): Alet => ({
  id: 'sorgu',
  girdiler: ['qx', 'qy'],
  yon: 'xy',
  yer: (g, frame) => (frame[nesne] ? { x: g['qx'] ?? 26, y: g['qy'] ?? 6 } : null),
  tasi: (n) => ({ qx: n.x, qy: n.y }),
});

export const sorguGirdileri = (qx = 26, qy = 6): Girdi[] => [
  { id: 'qx', min: SINIR2.xMin, max: SINIR2.xMax, adim: 0.5, varsayilan: qx },
  { id: 'qy', min: SINIR2.yMin, max: SINIR2.yMax, adim: 0.5, varsayilan: qy },
];

// Karar bölgeleri: grafik alanını nx × ny hücreye böler, her hücrenin ortasındaki noktanın sınıfını yazar.
export const ZEMIN = { nx: 28, ny: 12 } as const;
export function zeminOf(v: VeriTanimi, sinif: (x: number, y: number) => number) {
  let s = '';
  for (let r = 0; r < ZEMIN.ny; r++) {
    for (let c = 0; c < ZEMIN.nx; c++) {
      const x = v.xMin + ((c + 0.5) * (v.xMax - v.xMin)) / ZEMIN.nx;
      const y = v.yMax - ((r + 0.5) * (v.yMax - v.yMin)) / ZEMIN.ny;
      s += String(sinif(x, y));
    }
  }
  return { s, nx: ZEMIN.nx, ny: ZEMIN.ny };
}

// ----- Lojistik regresyon -----
export const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));
export const LOJISTIK = { merkez: 22, olcek: 5, adim: 500, lr: 0.5 } as const;

// Tek özellikli lojistik regresyon, gradyan inişiyle. Sıcaklık t = (x − 22) / 5 diye ölçeklenir, ağırlıklar
// sıfırdan başlar ve 500 adım ortalama çapraz entropi küçültülür. Sonuç sıcaklığın kendi birimine çevrilir:
// p = σ(w · x + b). Sınıflar tamamen ayrılabiliyorsa w sonsuza gitmek ister; sabit adım sayısı onu sınırlı tutar.
export function lojistikUydur(x: readonly number[], s: readonly number[]): { w: number; b: number } {
  let [a, c] = [0, 0];
  const t = x.map((v) => (v - LOJISTIK.merkez) / LOJISTIK.olcek);
  for (let k = 0; k < LOJISTIK.adim; k++) {
    let [ga, gc] = [0, 0];
    t.forEach((v, i) => {
      const e = sigmoid(a * v + c) - (s[i] ?? 0);
      ga += e * v;
      gc += e;
    });
    a -= (LOJISTIK.lr * ga) / t.length;
    c -= (LOJISTIK.lr * gc) / t.length;
  }
  const w = a / LOJISTIK.olcek;
  return { w, b: c - w * LOJISTIK.merkez };
}

// Ortalama ikili çapraz entropi. Olasılık 0 ya da 1'e çok yaklaşınca logaritma sonsuza gitmesin diye kırpılır.
export const KIRP = 1e-12;
export function capraz(p: number, s: number): number {
  const q = Math.min(1 - KIRP, Math.max(KIRP, p));
  return s === 1 ? -Math.log(q) : -Math.log(1 - q);
}
export const bce = (x: readonly number[], s: readonly number[], w: number, b: number) =>
  x.reduce((t, v, i) => t + capraz(sigmoid(w * v + b), s[i] ?? 0), 0) / x.length;

// Lojistik eğrinin iki tutamacı: orta, olasılığın 0,5 olduğu sıcaklık, yatayda kayar ve b'yi değiştirir; dik,
// olasılığın 0,75 olduğu nokta, ortaya yaklaştıkça eğri dikleşir ve w büyür.
const LN3 = Math.log(3);
export function sigmoidAletleri(nesne: string): Alet[] {
  const orta = (g: Readonly<Record<string, number>>) => -(g['b'] ?? 0) / (g['w'] ?? 1);
  // Nokta grafiğin dışına düşerse tutamaç gizlenir; değerler sağ panelden değişmeye devam eder.
  const icinde = (x: number) => x >= EKSEN_P.xMin && x <= EKSEN_P.xMax;
  return [
    {
      id: 'orta',
      girdiler: ['b'],
      yon: 'x',
      yer: (g, f) => (f[nesne] && (g['w'] ?? 0) > 0 && icinde(orta(g)) ? { x: orta(g), y: 0.5 } : null),
      tasi: (n, g) => ({ b: -(g['w'] ?? 1) * n.x }),
    },
    {
      id: 'dik',
      girdiler: ['w', 'b'],
      yon: 'x',
      yer: (g, f) => (f[nesne] && (g['w'] ?? 0) > 0 && icinde(orta(g) + LN3 / (g['w'] ?? 1)) ? { x: orta(g) + LN3 / (g['w'] ?? 1), y: 0.75 } : null),
      tasi: (n, g) => {
        const m = orta(g);
        const w = LN3 / Math.max(0.3, n.x - m);
        return { w, b: -w * m };
      },
    },
  ];
}

// ----- kNN -----
// Uzaklık iki özelliğin kendi birimleriyle ölçülür; sıralama için uzaklığın karesi yeter. Eşit uzaklıkta önce
// listede önce gelen gün sayılır.
export function komsular(d: Gunler, qx: number, qy: number, k: number): number[] {
  return d.x
    .map((a, i) => ({ i, u: (a - qx) ** 2 + ((d.y[i] ?? 0) - qy) ** 2 }))
    .sort((p, q) => p.u - q.u || p.i - q.i)
    .slice(0, k)
    .map((p) => p.i);
}

// Oy: komşuların çoğunluğu; eşitlikte en yakın komşunun sınıfı.
export function knnSinif(d: Gunler, qx: number, qy: number, k: number): { sinif: number; oy: number; komsu: number[] } {
  const komsu = komsular(d, qx, qy, k);
  const oy = komsu.filter((i) => d.s[i] === 1).length;
  const sinif = 2 * oy > k ? 1 : 2 * oy < k ? 0 : (d.s[komsu[0] ?? 0] ?? 0);
  return { sinif, oy, komsu };
}

// ----- Gauss Naive Bayes -----
// Her sınıf için her özelliğin ortalaması ve varyansı ayrı hesaplanır; özellikler birbirinden bağımsız sayılır.
// Varyansa küçük bir sayı eklenir: bir sınıfta bütün günler aynı sıcaklıktaysa bölme sıfıra düşmesin.
export const VARYANS_EK = 0.25;

export function naiveBayes(d: Gunler) {
  const sinif = (c: number) => {
    const idx = d.s.map((v, i) => (v === c ? i : -1)).filter((i) => i >= 0);
    const n = idx.length;
    const ort = (a: number[]) => idx.reduce((t, i) => t + (a[i] ?? 0), 0) / n;
    const mx = ort(d.x);
    const my = ort(d.y);
    const vx = idx.reduce((t, i) => t + ((d.x[i] ?? 0) - mx) ** 2, 0) / n + VARYANS_EK;
    const vy = idx.reduce((t, i) => t + ((d.y[i] ?? 0) - my) ** 2, 0) / n + VARYANS_EK;
    return { n, onsel: n / d.s.length, mx, my, vx, vy };
  };
  const siniflar = [sinif(0), sinif(1)] as const;
  const logYogunluk = (v: number, m: number, s2: number) => -0.5 * Math.log(2 * Math.PI * s2) - (v - m) ** 2 / (2 * s2);
  // Sonsal olasılık: önsel çarpı iki özelliğin yoğunluğu, sonra iki sınıf toplamı 1 olacak biçimde bölünür.
  const puan = (c: 0 | 1, x: number, y: number) => {
    const k = siniflar[c];
    return Math.log(k.onsel) + logYogunluk(x, k.mx, k.vx) + logYogunluk(y, k.my, k.vy);
  };
  const p1 = (x: number, y: number) => {
    const [a, b] = [puan(0, x, y), puan(1, x, y)];
    return 1 / (1 + Math.exp(a - b));
  };
  return { siniflar, puan, p1 };
}

// ----- Karar ağacı -----
export interface Dugum {
  readonly yaprak: boolean;
  readonly sinif: number;
  readonly n: number;
  readonly gini: number;
  // İç düğümde: özellik 0 sıcaklık, 1 güneş; eşik; sol eşikten küçükler.
  readonly ozellik?: number;
  readonly esik?: number;
  readonly sol?: Dugum;
  readonly sag?: Dugum;
  // Düğümün kapladığı bölge: çizgiler bu kutunun içine çizilir.
  readonly kutu: readonly [number, number, number, number];
}

const gini = (s: readonly number[]) => {
  if (s.length === 0) return 0;
  const p = s.filter((v) => v === 1).length / s.length;
  return 1 - p * p - (1 - p) * (1 - p);
};
const cogunluk = (s: readonly number[]) => (2 * s.filter((v) => v === 1).length > s.length ? 1 : 0);

// CART: her düğümde, iki özellik ve ardışık değerlerin orta noktaları arasından ağırlıklı Gini'yi en çok düşüren
// bölme seçilir. Eşitlikte önce sıcaklık, sonra küçük eşik. Düğüm saf olunca ya da derinlik dolunca durur.
export function agacKur(d: Gunler, derinlik: number, kutu: readonly [number, number, number, number] = [EKSEN2.xMin, EKSEN2.xMax, EKSEN2.yMin, EKSEN2.yMax], idx: number[] = d.x.map((_, i) => i)): Dugum {
  const s = idx.map((i) => d.s[i] ?? 0);
  const g = gini(s);
  const yaprak: Dugum = { yaprak: true, sinif: cogunluk(s), n: idx.length, gini: g, kutu };
  if (derinlik <= 0 || g === 0 || idx.length < 2) return yaprak;
  let en: { ozellik: number; esik: number; puan: number } | null = null;
  for (const ozellik of [0, 1]) {
    const deger = (i: number) => (ozellik === 0 ? d.x[i] : d.y[i]) ?? 0;
    const sirali = [...new Set(idx.map(deger))].sort((a, b) => a - b);
    for (let k = 0; k + 1 < sirali.length; k++) {
      const esik = ((sirali[k] ?? 0) + (sirali[k + 1] ?? 0)) / 2;
      const sol = idx.filter((i) => deger(i) < esik).map((i) => d.s[i] ?? 0);
      const sag = idx.filter((i) => deger(i) >= esik).map((i) => d.s[i] ?? 0);
      const puan = (sol.length * gini(sol) + sag.length * gini(sag)) / idx.length;
      if (!en || puan < en.puan - 1e-12) en = { ozellik, esik, puan };
    }
  }
  if (!en || en.puan >= g - 1e-12) return yaprak;
  const { ozellik, esik } = en;
  const deger = (i: number) => (ozellik === 0 ? d.x[i] : d.y[i]) ?? 0;
  const [x0, x1, y0, y1] = kutu;
  const solKutu: [number, number, number, number] = ozellik === 0 ? [x0, esik, y0, y1] : [x0, x1, y0, esik];
  const sagKutu: [number, number, number, number] = ozellik === 0 ? [esik, x1, y0, y1] : [x0, x1, esik, y1];
  return {
    ...yaprak,
    yaprak: false,
    ozellik,
    esik,
    sol: agacKur(d, derinlik - 1, solKutu, idx.filter((i) => deger(i) < esik)),
    sag: agacKur(d, derinlik - 1, sagKutu, idx.filter((i) => deger(i) >= esik)),
  };
}

export function agacSinif(k: Dugum, x: number, y: number): number {
  if (k.yaprak || !k.sol || !k.sag) return k.sinif;
  const v = k.ozellik === 0 ? x : y;
  return agacSinif(v < (k.esik ?? 0) ? k.sol : k.sag, x, y);
}

// Ağacın iç düğümleri, kökten başlayarak genişlik sırasıyla: sahnede bölme çizgileri bu sırayla belirir.
export function icDugumler(k: Dugum): Dugum[] {
  const out: Dugum[] = [];
  const kuyruk = [k];
  while (kuyruk.length) {
    const d = kuyruk.shift()!;
    if (d.yaprak || !d.sol || !d.sag) continue;
    out.push(d);
    kuyruk.push(d.sol, d.sag);
  }
  return out;
}

export const yaprakSayisi = (k: Dugum): number => (k.yaprak || !k.sol || !k.sag ? 1 : yaprakSayisi(k.sol) + yaprakSayisi(k.sag));

// ----- Topluluk: torbalama -----
// Her ağaç, günlerden yerine koyarak çekilmiş 16 günlük bir örneklemle kurulur; aynı gün birkaç kez gelebilir,
// bazı günler hiç gelmez. Örneklemler tohumlu üreteçten çekilir, defter aynı sayıları üretir. Tahmin, ağaçların
// oylarıdır; oylar eşitse tükenir denir.
export function orneklemler(tohum: number, agacSayisi: number): number[][] {
  const u = tohumluUretec(Math.round(tohum));
  return Array.from({ length: agacSayisi }, () => Array.from({ length: M }, () => u.tamsayi(0, M - 1)));
}

export function orman(d: Gunler, tohum: number, agacSayisi: number, derinlik: number) {
  const agaclar = orneklemler(tohum, agacSayisi).map((idx) => ({ idx, kok: agacKur(d, derinlik, undefined, idx) }));
  const oy = (x: number, y: number) => agaclar.filter((a) => agacSinif(a.kok, x, y) === 1).length;
  const sinif = (x: number, y: number) => (2 * oy(x, y) >= agaclar.length ? 1 : 0);
  return { agaclar, oy, sinif };
}

// ----- SVM -----
// Yumuşak marjlı doğrusal SVM, Pegasos yöntemiyle: özellikler u = (x − 22) / 6, v = (y − 6) / 3 diye ölçeklenir,
// sabit terim üçüncü bir özellik olarak eklenir. Amaç λ/2 · |w|² + ortalama menteşe kaybı; λ = 1 / (n · C).
// Her adımda adım boyu 1 / (λ · t). Sınıflar −1 ve +1.
export const SVM = { adim: 4000, xm: 22, xs: 6, ym: 6, ys: 3 } as const;
const svmOzellik = (x: number, y: number) => [(x - SVM.xm) / SVM.xs, (y - SVM.ym) / SVM.ys, 1] as const;

export function svmUydur(d: Gunler, C: number): { w1: number; w2: number; b: number } {
  const n = d.x.length;
  const lambda = 1 / (n * C);
  let w = [0, 0, 0];
  for (let t = 1; t <= SVM.adim; t++) {
    const eta = 1 / (lambda * t);
    const g = w.map((v) => lambda * v);
    d.x.forEach((a, i) => {
      const z = svmOzellik(a, d.y[i] ?? 0);
      const yi = d.s[i] === 1 ? 1 : -1;
      if (yi * (w[0]! * z[0] + w[1]! * z[1] + w[2]! * z[2]) < 1) for (let k = 0; k < 3; k++) g[k]! -= (yi * z[k]!) / n;
    });
    w = w.map((v, k) => v - eta * g[k]!);
  }
  return { w1: w[0]!, w2: w[1]!, b: w[2]! };
}

export const svmPuan = (m: { w1: number; w2: number; b: number }, x: number, y: number) => {
  const z = svmOzellik(x, y);
  return m.w1 * z[0] + m.w2 * z[1] + m.b * z[2];
};

// Puanı k olan noktalar ham birimde bir doğrudur: k = 0 karar sınırı, ±1 marj çizgileri. Doğru neredeyse
// dikeyse eğim yerine tek bir sıcaklık döner.
export function svmCizgisi(m: { w1: number; w2: number; b: number }, k: number): { w: number; b: number } | { x: number } {
  if (Math.abs(m.w2) < 1e-6) return { x: SVM.xm + (SVM.xs * (k - m.b)) / (m.w1 || 1e-6) };
  return { w: -(m.w1 * SVM.ys) / (SVM.xs * m.w2), b: SVM.ym + (SVM.ys * (k - m.b + (m.w1 * SVM.xm) / SVM.xs)) / m.w2 };
}

// ----- Kernel hilesi -----
// Tek özellikli bir veri: çok soğuk ve çok sıcak günlerde dondurma tükenmiyor, ılık günlerde tükeniyor. Tek bir
// sıcaklık eşiği bu iki sınıfı ayıramaz; z = (x − m)² ile ikinci bir eksen eklenince yatay bir çizgi ayırır.
export const ILIK = {
  x: [10, 13, 16, 19, 21, 23, 25, 27, 29, 32, 35, 38],
  s: [0, 0, 0, 1, 1, 1, 1, 1, 1, 0, 0, 0],
} as const;
export const kxId = (i: number) => `kx${i}`;

// z ekseninde en az hatayla ayıran eşik: sıralı z değerlerinin ortaları denenir, eşitlikte küçük olan. Eşiğin
// altı tükenir, üstü tükenmez sayılır.
export function zEsigi(z: readonly number[], s: readonly number[]): { esik: number; hata: number } {
  const sirali = [...new Set(z)].sort((a, b) => a - b);
  const adaylar = [sirali[0]! - 1, ...sirali.slice(0, -1).map((v, k) => (v + sirali[k + 1]!) / 2), sirali[sirali.length - 1]! + 1];
  let en = { esik: adaylar[0]!, hata: Infinity };
  for (const e of adaylar) {
    const hata = z.filter((v, i) => (v < e ? 1 : 0) !== s[i]).length;
    if (hata < en.hata) en = { esik: e, hata };
  }
  return en;
}

// ----- Karışıklık matrisi ve ROC -----
export interface Karisiklik {
  readonly dp: number;
  readonly yp: number;
  readonly yn: number;
  readonly dn: number;
}

export function karisiklik(p: readonly number[], s: readonly number[], esik: number): Karisiklik {
  let [dp, yp, yn, dn] = [0, 0, 0, 0];
  p.forEach((q, i) => {
    const tahmin = q >= esik ? 1 : 0;
    if (tahmin === 1 && s[i] === 1) dp++;
    else if (tahmin === 1) yp++;
    else if (s[i] === 1) yn++;
    else dn++;
  });
  return { dp, yp, yn, dn };
}

// Payda 0 ise ölçüt tanımsızdır; 0 döner, konu bunu ayrıca uyarır.
export const oran = (a: number, b: number) => (b === 0 ? 0 : a / b);

export function olcutler(k: Karisiklik) {
  const n = k.dp + k.yp + k.yn + k.dn;
  const kesinlik = oran(k.dp, k.dp + k.yp);
  const duyarlilik = oran(k.dp, k.dp + k.yn);
  const f1 = oran(2 * kesinlik * duyarlilik, kesinlik + duyarlilik);
  return { dogruluk: oran(k.dp + k.dn, n), kesinlik, duyarlilik, f1, ypo: oran(k.yp, k.yp + k.dn) };
}

// ROC: eşik en büyükten en küçüğe inerken yanlış pozitif ve doğru pozitif oranları. Eşikler, olasılıkların
// kendileri ile 1'in üstüdür; ilk nokta (0, 0), son nokta (1, 1). Alan yamuklarla toplanır.
export function roc(p: readonly number[], s: readonly number[]) {
  const esikler = [Infinity, ...[...new Set(p)].sort((a, b) => b - a)];
  const noktalar = esikler.map((e) => {
    const k = karisiklik(p, s, e);
    return { esik: e, ypo: oran(k.yp, k.yp + k.dn), dpo: oran(k.dp, k.dp + k.yn) };
  });
  let alan = 0;
  for (let i = 1; i < noktalar.length; i++) {
    const [a, b] = [noktalar[i - 1]!, noktalar[i]!];
    alan += ((b.ypo - a.ypo) * (a.dpo + b.dpo)) / 2;
  }
  return { noktalar, alan };
}
