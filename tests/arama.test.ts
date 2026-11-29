import { describe, expect, it } from 'vitest';
import { ara, bul, HARITALAR, manhattan } from '@/lib/arama';

describe('ızgarada arama', () => {
  it('haritalar 12 × 7, birer başlangıç ve hedefleri var', () => {
    for (const h of HARITALAR) {
      expect(h).toHaveLength(7);
      for (const s of h) expect(s).toHaveLength(12);
      expect(bul(h, 'S')).toEqual([0, 0]);
      expect(bul(h, 'G')).toEqual([6, 11]);
    }
  });

  it('her algoritma her haritada hedefe ulaşan, duvardan geçmeyen, kesintisiz bir yol bulur', () => {
    for (const h of HARITALAR) {
      for (const alg of ['bfs', 'dfs', 'ucs', 'acgozlu', 'astar'] as const) {
        const { yol } = ara(h, alg);
        expect(yol[0]).toEqual([0, 0]);
        expect(yol.at(-1)).toEqual([6, 11]);
        for (let i = 1; i < yol.length; i++) {
          const [a, b] = [yol[i - 1], yol[i]];
          expect(manhattan(a!, b!)).toBe(1);
          expect(h[b![0]]![b![1]]).not.toBe('#');
        }
      }
    }
  });

  it('BFS en az adımlı, UCS ve A* en düşük maliyetli yolu bulur', () => {
    for (const h of HARITALAR) {
      const bfs = ara(h, 'bfs');
      const ucs = ara(h, 'ucs');
      const astar = ara(h, 'astar');
      for (const alg of ['dfs', 'ucs', 'acgozlu', 'astar'] as const) expect(ara(h, alg).yol.length).toBeGreaterThanOrEqual(bfs.yol.length);
      expect(astar.maliyet).toBe(ucs.maliyet);
      for (const alg of ['bfs', 'dfs', 'acgozlu'] as const) expect(ara(h, alg).maliyet).toBeGreaterThanOrEqual(ucs.maliyet);
    }
  });

  it('A* uniform cost aramadan fazla hücre açmaz', () => {
    for (const h of HARITALAR) expect(ara(h, 'astar').kayitlar.length).toBeLessThanOrEqual(ara(h, 'ucs').kayitlar.length);
  });

  it('çamurlu haritada uniform cost çamurdan kaçar, BFS kaçmaz; A* daha az hücre açar', () => {
    const h = HARITALAR[1]!;
    expect(ara(h, 'ucs').maliyet).toBe(23);
    expect(ara(h, 'bfs').maliyet).toBe(25);
    expect(ara(h, 'astar').kayitlar.length).toBeLessThan(ara(h, 'ucs').kayitlar.length);
  });
});
