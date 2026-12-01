import { describe, expect, it } from 'vitest';
import xor from '../icerik/05-sinir-agi/xor/konu.ts';
import { ayrilabilirMi, perceptron } from '@/lib/sinir';

describe('perceptron ve ayrılabilirlik', () => {
  it('16 kapının hangisinin ayrılabildiğini perceptron yakınsamasıyla aynı bulur', () => {
    for (let k = 0; k < 16; k++) {
      const y = [0, 1, 2, 3].map((i) => (k >> i) & 1);
      // Yakınsama teoremi: ayrılabilir veride perceptron sonlu adımda durur; 100 epok dört nokta için bol bol yeter.
      expect(ayrilabilirMi(y), y.join('')).toBe(perceptron(y, { w1: 0, w2: 0, b: 0 }, 1, 100).ogrendi);
    }
  });

  it('XOR konusu ayrılabilir ama 10 epokta bitmeyen kapıya imkansız demez', () => {
    const girdi = { kapi: 1, y0: 0, y1: 0, y2: 0, y3: 1, lr: 0.05, w1: -1, w2: -1, b: 1 };
    const adimlar = xor.uret(girdi).timeline.steps.map((s) => s.id);
    expect(adimlar).toContain('yavas');
    expect(adimlar).not.toContain('imkansiz');
  });
});
