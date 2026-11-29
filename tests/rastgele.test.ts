import { describe, expect, it } from 'vitest';
import { tohumluUretec } from '@/lib/rastgele';

const ilk = (tohum: number, n: number) => {
  const u = tohumluUretec(tohum);
  return Array.from({ length: n }, () => u.sayi());
};

describe('tohumluUretec', () => {
  it('aynı tohum her seferinde aynı diziyi verir', () => {
    expect(ilk(42, 20)).toEqual(ilk(42, 20));
  });

  it('farklı tohumlar farklı diziler verir', () => {
    expect(ilk(42, 5)).not.toEqual(ilk(43, 5));
  });

  // Beklenen değerler aynı algoritmanın Python ile yazılmış ayrı bir uygulamasından alındı.
  it('bilinen ilk değerleri değişmez; algoritma değişirse eski sahneler bozulur', () => {
    expect(ilk(1, 3).map((x) => x.toFixed(10))).toEqual(['0.6270739406', '0.0027357212', '0.5274470400']);
  });

  it('sayılar [0, 1) aralığında ve ortalaması 0.5 civarında', () => {
    const dizi = ilk(7, 20000);
    expect(Math.min(...dizi)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...dizi)).toBeLessThan(1);
    const ort = dizi.reduce((a, b) => a + b, 0) / dizi.length;
    expect(ort).toBeGreaterThan(0.49);
    expect(ort).toBeLessThan(0.51);
  });

  it('tamsayi iki ucu da üretir ve dışına çıkmaz', () => {
    const u = tohumluUretec(3);
    const gorulen = new Set(Array.from({ length: 2000 }, () => u.tamsayi(1, 6)));
    expect([...gorulen].sort()).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('tek değerli aralıkta hep o değeri verir', () => {
    const u = tohumluUretec(3);
    expect(Array.from({ length: 10 }, () => u.tamsayi(5, 5))).toEqual(Array(10).fill(5));
  });

  it('normal dağılımın ortalaması ve sapması yaklaşık doğru', () => {
    const u = tohumluUretec(11);
    const dizi = Array.from({ length: 20000 }, () => u.normal(10, 2));
    const ort = dizi.reduce((a, b) => a + b, 0) / dizi.length;
    const sapma = Math.sqrt(dizi.reduce((a, b) => a + (b - ort) ** 2, 0) / dizi.length);
    expect(ort).toBeCloseTo(10, 1);
    expect(sapma).toBeGreaterThan(1.9);
    expect(sapma).toBeLessThan(2.1);
  });

  it('karistir aynı elemanları verir ve asıl diziyi değiştirmez', () => {
    const asil = [1, 2, 3, 4, 5, 6, 7, 8];
    const k = tohumluUretec(5).karistir(asil);
    expect(asil).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect([...k].sort((a, b) => a - b)).toEqual(asil);
    expect(k).not.toEqual(asil);
  });

  it('boş ve tek elemanlı diziyi karıştırmak hata vermez', () => {
    const u = tohumluUretec(5);
    expect(u.karistir([])).toEqual([]);
    expect(u.karistir(['a'])).toEqual(['a']);
  });

  it('hatalı girdiye açık hata verir', () => {
    expect(() => tohumluUretec(Number.NaN)).toThrow(RangeError);
    expect(() => tohumluUretec(Number.POSITIVE_INFINITY)).toThrow(RangeError);
    const u = tohumluUretec(1);
    expect(() => u.aralik(2, 2)).toThrow(RangeError);
    expect(() => u.tamsayi(6, 1)).toThrow(RangeError);
    expect(() => u.tamsayi(1.5, 3)).toThrow(RangeError);
    expect(() => u.normal(0, -1)).toThrow(RangeError);
  });
});
