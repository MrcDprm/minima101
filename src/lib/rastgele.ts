// Tohumlu rastgele sayı üreteci. Parçacık sürüsü, k-means başlangıcı ve dropout gibi konular
// rastgelelik kullanır; aynı tohum her seferinde aynı sayıları verir ki geri düğmesi, adıma atlama
// ve testler hep aynı sahneyi görsün. Algoritma mulberry32: 32 bitlik durum, hızlı ve küçük.
// Kriptografik değildir; güvenlik gerektiren hiçbir yerde kullanılmaz.

export interface Uretec {
  /** [0, 1) aralığında sayı */
  sayi(): number;
  /** [alt, ust) aralığında sayı */
  aralik(alt: number, ust: number): number;
  /** [alt, ust] aralığında tam sayı, iki uç dahil */
  tamsayi(alt: number, ust: number): number;
  /** Ortalaması ve standart sapması verilen normal dağılımdan bir sayı */
  normal(ortalama?: number, sapma?: number): number;
  /** Dizinin karıştırılmış bir kopyası; asıl dizi değişmez */
  karistir<T>(dizi: readonly T[]): T[];
}

export function tohumluUretec(tohum: number): Uretec {
  if (!Number.isFinite(tohum)) throw new RangeError(`Tohum sonlu bir sayı olmalı: ${tohum}`);
  let durum = Math.trunc(tohum) >>> 0;

  const sayi = (): number => {
    durum = (durum + 0x6d2b79f5) >>> 0;
    let t = durum;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const aralik = (alt: number, ust: number): number => {
    if (!(ust > alt)) throw new RangeError(`Üst sınır alttan büyük olmalı: ${alt}, ${ust}`);
    return alt + (ust - alt) * sayi();
  };

  const tamsayi = (alt: number, ust: number): number => {
    if (!Number.isInteger(alt) || !Number.isInteger(ust)) throw new RangeError('Sınırlar tam sayı olmalı');
    if (ust < alt) throw new RangeError(`Üst sınır alttan küçük olamaz: ${alt}, ${ust}`);
    return alt + Math.floor(sayi() * (ust - alt + 1));
  };

  // Box-Muller: iki düzgün sayıdan bir normal sayı. log(0) olmasın diye ilk sayı 0 ise yeniden çekilir.
  const normal = (ortalama = 0, sapma = 1): number => {
    if (!(sapma >= 0)) throw new RangeError(`Standart sapma negatif olamaz: ${sapma}`);
    let u = 0;
    while (u === 0) u = sayi();
    const v = sayi();
    return ortalama + sapma * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };

  // Fisher-Yates: her sıralama eşit olasılıkla çıkar.
  const karistir = <T,>(dizi: readonly T[]): T[] => {
    const kopya = [...dizi];
    for (let i = kopya.length - 1; i > 0; i--) {
      const j = Math.floor(sayi() * (i + 1));
      [kopya[i], kopya[j]] = [kopya[j] as T, kopya[i] as T];
    }
    return kopya;
  };

  return { sayi, aralik, tamsayi, normal, karistir };
}
