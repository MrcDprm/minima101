import { describe, expect, it } from 'vitest';
import konu, { egim, inis, kayip } from '../icerik/03-ornekten-ogrenmek/gradyan-inisi/konu.ts';

// Bu kayıpta her adım dibe olan uzaklığı (1 − 2·lr) ile çarpar: w_k − 3 = (1 − 2·lr)^k · (w_0 − 3).
const kapali = (w0: number, lr: number, k: number) => 3 + (1 - 2 * lr) ** k * (w0 - 3);

describe('gradyan inişi', () => {
  it('kayıp ve eğim formülleri', () => {
    expect(kayip(3)).toBe(0.5);
    expect(kayip(-1)).toBe(16.5);
    expect(egim(3)).toBe(0);
    expect(egim(-1)).toBe(-8);
  });

  it('her adım kapalı formülle aynı sonucu verir', () => {
    for (const [w0, lr] of [[-1, 0.2], [7, 0.1], [0, 0.7], [-2, 1.05]] as const) {
      inis(w0, lr).forEach((w, k) => expect(w).toBeCloseTo(kapali(w0, lr, k), 9));
    }
  });

  it('çözümlü sorudaki örnek: w = 5, lr = 0,25 iki adımda 3,5', () => {
    expect(inis(5, 0.25, 2)).toEqual([5, 4, 3.5]);
  });

  it('varsayılan girdiyle top dibe ulaşır ve uyarı çıkmaz', () => {
    const u = konu.uret({ lr: 0.2, w0: -1 });
    expect(u.timeline.steps.at(-1)?.id).toBe('dip');
    expect(u.uyari).toBeUndefined();
  });

  it('öğrenme oranı 1i geçince top kaçar ve uyarı verilir', () => {
    const u = konu.uret({ lr: 1.05, w0: -1 });
    expect(u.timeline.steps.at(-1)?.id).toBe('kacti');
    expect(u.uyari).toBe('buyuk');
  });

  it('0,5 ile 1 arasında zikzak çizerek dibe iner', () => {
    const u = konu.uret({ lr: 0.7, w0: -1 });
    expect(u.timeline.steps.at(-1)?.id).toBe('dip');
    expect(u.uyari).toBe('zikzak');
  });

  it('küçük öğrenme oranında 8 adım yetmez', () => {
    const u = konu.uret({ lr: 0.02, w0: -1 });
    expect(u.timeline.steps.at(-1)?.id).toBe('yavas');
    expect(u.uyari).toBe('kucuk');
  });

  it('tam dipten başlayınca hiç hareket etmez', () => {
    expect(inis(3, 0.5)).toEqual(Array(9).fill(3));
    expect(konu.uret({ lr: 0.5, w0: 3 }).timeline.steps.at(-1)?.id).toBe('dip');
  });
});
