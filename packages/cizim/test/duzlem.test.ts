import { describe, expect, it } from 'vitest';
import { birim, etiketYeri, icinde, okCizgisi, px, py, yMaxOf, type DuzlemOlcek } from '../src/index.ts';

const o: DuzlemOlcek = { xMin: -5, xMax: 6, yMin: -2, alan: { x: 220, y: 52, genislik: 440, yukseklik: 256 } };

describe('vektör düzlemi', () => {
  it('iki eksende birim aynı', () => {
    expect(birim(o)).toBe(40);
    expect(yMaxOf(o)).toBeCloseTo(4.4, 10);
  });

  it('köşeler alanın köşelerine düşer', () => {
    expect(px(o, -5)).toBe(220);
    expect(px(o, 6)).toBe(660);
    expect(py(o, -2)).toBe(308);
    expect(py(o, yMaxOf(o))).toBeCloseTo(52, 10);
  });

  it('aralık dışı ya da sayı olmayan nokta içeride sayılmaz', () => {
    expect(icinde(o, 0, 0)).toBe(true);
    expect(icinde(o, 7, 0)).toBe(false);
    expect(icinde(o, 0, Number.NaN)).toBe(false);
  });

  it('ok gövdesi ok başına taşmaz, sıfır uzunlukta ok tek nokta kalır', () => {
    const c = okCizgisi(0, 0, 100, 0, 13);
    expect(c.x2).toBeLessThan(100);
    expect(okCizgisi(5, 5, 5, 5, 13).uzunluk).toBe(0);
  });

  it('etiket okun doğrultusunda ucun ötesine yerleşir', () => {
    expect(etiketYeri(0, 0, 100, 0).hiza).toBe('start');
    expect(etiketYeri(0, 0, -100, 0).hiza).toBe('end');
    expect(etiketYeri(0, 0, 0, -100).hiza).toBe('middle');
    expect(etiketYeri(0, 0, 100, 0).x).toBeGreaterThan(100);
  });
});
