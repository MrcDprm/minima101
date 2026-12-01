// 5. ünitenin ortak hesapları: aktivasyon fonksiyonları, mantık kapıları ve perceptron öğrenme kuralı.

// Aktivasyon fonksiyonları ve türevleri. Basamak sıfırda 1'e sıçrar.
export const AKTIVASYON: Readonly<Record<string, (z: number) => number>> = {
  adim: (z) => (z >= 0 ? 1 : 0),
  sigmoid: (z) => 1 / (1 + Math.exp(-z)),
  tanh: (z) => Math.tanh(z),
  relu: (z) => Math.max(0, z),
  sigmoidTurev: (z) => {
    const s = 1 / (1 + Math.exp(-z));
    return s * (1 - s);
  },
  tanhTurev: (z) => 1 - Math.tanh(z) ** 2,
  reluTurev: (z) => (z > 0 ? 1 : 0),
};
export const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));
export const adim = (z: number) => (z >= 0 ? 1 : 0);

// Mantık kapıları: dört girdi çifti ve her kapının çıktısı.
export const KAPI_GIRDI = [
  [0, 0],
  [0, 1],
  [1, 0],
  [1, 1],
] as const;
export const KAPILAR = { ve: [0, 0, 0, 1], veya: [0, 1, 1, 1], xor: [0, 1, 1, 0] } as const;
export type Kapi = keyof typeof KAPILAR;

// İki girdili 16 kapıdan yalnızca özel veya ve tersi tek bir doğruyla ayrılamaz: iki sınıf çaprazlara düşer.
export const ayrilabilirMi = (y: readonly number[]) => !(y[0] === y[3] && y[1] === y[2] && y[0] !== y[1]);

export interface Agirlik {
  readonly w1: number;
  readonly w2: number;
  readonly b: number;
}

export interface Guncelleme extends Agirlik {
  readonly epok: number;
  // Hatalı bulunan nokta ve o noktadaki beklenen ve verilen çıktı.
  readonly nokta: number;
  readonly beklenen: number;
  readonly cikti: number;
}

// Perceptron öğrenme kuralı: noktalar sırayla gezilir; çıktı yanlışsa w ← w + η · (y − ŷ) · x, b ← b + η · (y − ŷ).
// Bir epokta hiç hata kalmazsa öğrenme biter; en çok epok sayısına kadar sürer.
export function perceptron(y: readonly number[], bas: Agirlik, lr: number, enCokEpok = 10) {
  let w = { ...bas };
  const guncellemeler: Guncelleme[] = [];
  let ogrendi = false;
  let epok = 0;
  for (epok = 1; epok <= enCokEpok; epok++) {
    let hata = 0;
    KAPI_GIRDI.forEach(([a, c], i) => {
      const cikti = adim(w.w1 * a + w.w2 * c + w.b);
      const fark = (y[i] ?? 0) - cikti;
      if (fark === 0) return;
      hata++;
      w = { w1: w.w1 + lr * fark * a, w2: w.w2 + lr * fark * c, b: w.b + lr * fark };
      guncellemeler.push({ ...w, epok, nokta: i, beklenen: y[i] ?? 0, cikti });
    });
    if (hata === 0) {
      ogrendi = true;
      break;
    }
  }
  return { son: w, guncellemeler, ogrendi, epok: Math.min(epok, enCokEpok) };
}

// w₁ · x + w₂ · y + b = 0 doğrusu: eğik doğru, dikey parça ya da hiç doğru yok, yani her yer aynı sınıf.
export function sinirDogrusu(w: Agirlik): { w: number; b: number } | { x: number } | null {
  if (Math.abs(w.w2) > 1e-9) return { w: -w.w1 / w.w2, b: -w.b / w.w2 };
  if (Math.abs(w.w1) > 1e-9) return { x: -w.b / w.w1 };
  return null;
}

// ----- Eğitim döngüsü -----
// İki girdili, H sigmoid gizli nöronlu, bir sigmoid çıktılı ağ. Dört kapı noktasında tam yığın gradyan inişiyle,
// ikili çapraz entropiyle eğitilir. Başlangıç ağırlıkları tohumdan [−1, 1) aralığında çekilir: sıra her gizli
// nöron için w₁, w₂, b, sonra çıktı ağırlıkları, en son çıktının sabiti.
export interface AgParametre {
  readonly w1: number[];
  readonly w2: number[];
  readonly b: number[];
  readonly v: number[];
  c: number;
}

export function rastgeleAg(gizli: number, sayi: () => number): AgParametre {
  const p: AgParametre = { w1: [], w2: [], b: [], v: [], c: 0 };
  for (let j = 0; j < gizli; j++) {
    p.w1.push(-1 + 2 * sayi());
    p.w2.push(-1 + 2 * sayi());
    p.b.push(-1 + 2 * sayi());
  }
  for (let j = 0; j < gizli; j++) p.v.push(-1 + 2 * sayi());
  p.c = -1 + 2 * sayi();
  return p;
}

export function agCikti(p: AgParametre, a: number, c: number): number {
  let z = p.c;
  for (let j = 0; j < p.v.length; j++) z += (p.v[j] ?? 0) * sigmoid((p.w1[j] ?? 0) * a + (p.w2[j] ?? 0) * c + (p.b[j] ?? 0));
  return sigmoid(z);
}

export function capraz(y: readonly number[], p: AgParametre): number {
  let toplam = 0;
  KAPI_GIRDI.forEach(([a, c], i) => {
    const q = Math.min(1 - 1e-12, Math.max(1e-12, agCikti(p, a, c)));
    toplam += y[i] === 1 ? -Math.log(q) : -Math.log(1 - q);
  });
  return toplam / KAPI_GIRDI.length;
}

// Bir epok: dört noktanın gradyanı toplanır, ortalaması alınır, ağırlıklar bir kez güncellenir.
export function epok(y: readonly number[], p: AgParametre, lr: number): void {
  const H = p.v.length;
  const g = { w1: new Array<number>(H).fill(0), w2: new Array<number>(H).fill(0), b: new Array<number>(H).fill(0), v: new Array<number>(H).fill(0), c: 0 };
  const n = KAPI_GIRDI.length;
  KAPI_GIRDI.forEach(([a, c], i) => {
    const h = p.v.map((_, j) => sigmoid((p.w1[j] ?? 0) * a + (p.w2[j] ?? 0) * c + (p.b[j] ?? 0)));
    let z = p.c;
    for (let j = 0; j < H; j++) z += (p.v[j] ?? 0) * (h[j] ?? 0);
    // Sigmoid çıktı ile çapraz entropinin birlikte türevi sade: ŷ − t.
    const d = (sigmoid(z) - (y[i] ?? 0)) / n;
    g.c += d;
    for (let j = 0; j < H; j++) {
      const hj = h[j] ?? 0;
      g.v[j]! += d * hj;
      const dh = d * (p.v[j] ?? 0) * hj * (1 - hj);
      g.w1[j]! += dh * a;
      g.w2[j]! += dh * c;
      g.b[j]! += dh;
    }
  });
  for (let j = 0; j < H; j++) {
    p.w1[j]! -= lr * (g.w1[j] ?? 0);
    p.w2[j]! -= lr * (g.w2[j] ?? 0);
    p.b[j]! -= lr * (g.b[j] ?? 0);
    p.v[j]! -= lr * (g.v[j] ?? 0);
  }
  p.c -= lr * g.c;
}

export interface Anlik {
  readonly epok: number;
  readonly p: AgParametre;
  readonly kayip: number;
  readonly cikti: number[];
  readonly dogru: number;
}

// Eğitimi çalıştırır ve istenen epoklarda ağın bir kopyasını, kaybını ve doğru sayısını kaydeder.
export function egit(y: readonly number[], baslangic: AgParametre, lr: number, anlar: readonly number[]): Anlik[] {
  const p: AgParametre = { w1: [...baslangic.w1], w2: [...baslangic.w2], b: [...baslangic.b], v: [...baslangic.v], c: baslangic.c };
  const kaydet = (e: number): Anlik => {
    const cikti = KAPI_GIRDI.map(([a, c]) => agCikti(p, a, c));
    return {
      epok: e,
      p: { w1: [...p.w1], w2: [...p.w2], b: [...p.b], v: [...p.v], c: p.c },
      kayip: capraz(y, p),
      cikti,
      dogru: cikti.filter((q, i) => (q >= 0.5 ? 1 : 0) === y[i]).length,
    };
  };
  const sonuc: Anlik[] = [];
  let e = 0;
  for (const an of anlar) {
    while (e < an) {
      epok(y, p, lr);
      e++;
    }
    sonuc.push(kaydet(e));
  }
  return sonuc;
}
