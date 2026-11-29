import { describe, expect, it } from 'vitest';
import { gorunur, kesitYolu, tegetUclari, topMerkezi, toprakTonu, wOf, xOf, yOf, type Olcek } from '../src/index.ts';

const o: Olcek = { wMin: -2, wMax: 8, yMax: 25, alan: { x: 60, y: 80, genislik: 600, yukseklik: 200 } };
const f = (w: number) => (w - 3) ** 2 + 0.5;

describe('arazi ölçeği', () => {
  it('tanım aralığının uçları alanın kenarlarına düşer', () => {
    expect(xOf(o, -2)).toBe(60);
    expect(xOf(o, 8)).toBe(660);
    expect(wOf(o, xOf(o, 2.5))).toBeCloseTo(2.5, 10);
  });

  it('0 alanın dibine, yMax tepesine düşer; daha büyüğü tepede düzleşir', () => {
    expect(yOf(o, 0)).toBe(280);
    expect(yOf(o, 25)).toBe(80);
    expect(yOf(o, 1000)).toBe(80);
  });

  it('kesit sahnenin dibinden başlar ve kapanır', () => {
    const d = kesitYolu(o, f, { genislik: 720, yukseklik: 300 }, 0, 10);
    expect(d.startsWith('M0 300')).toBe(true);
    expect(d.endsWith('Z')).toBe(true);
    expect(d).toContain('L720 300');
  });

  it('teğet, eğimi sıfır olan dipte yataydır', () => {
    const t = tegetUclari(o, f, 0, 3, 40);
    expect(t.y1).toBeCloseTo(t.y2, 10);
    expect(t.x2 - t.x1).toBeCloseTo(80, 10);
  });

  it('top yüzeyin üstünde durur', () => {
    const m = topMerkezi(o, f, 3, 12);
    expect(m.y).toBeCloseTo(yOf(o, f(3)) - 12, 10);
  });

  it('aralık dışındaki ya da tepeyi aşan değerler görünmez', () => {
    expect(gorunur(o, f, 3)).toBe(true);
    expect(gorunur(o, f, -3)).toBe(false);
    expect(gorunur(o, f, 8.5)).toBe(false);
    expect(gorunur(o, f, Number.NaN)).toBe(false);
    expect(gorunur(o, (w) => w * 100, 1)).toBe(false);
  });

  it('toprak tonu uçlarda sınırlanır', () => {
    expect(toprakTonu(-1)).toBe('#ede6cf');
    expect(toprakTonu(2)).toBe('#7e6550');
  });
});
