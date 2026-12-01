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
