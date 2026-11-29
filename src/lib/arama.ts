// Izgara üzerinde arama: BFS, DFS, uniform cost, açgözlü ve A*. Adımlar Python defterindekiyle birebir aynı
// sırada üretilir: komşular yukarı, sağ, aşağı, sol sırasıyla; öncelikli kuyrukta eşitlikte ilk eklenen önce çıkar.

// Üç hazır labirent. '#' duvar, '~' çamur (girmesi 3 birim), '.' düz yol (1 birim), S başlangıç, G hedef.
export const HARITALAR: readonly (readonly string[])[] = [
  ['S...#.......', '.##.#.###.#.', '.#..#...#.#.', '.#.###.##.#.', '.#.....#..#.', '.####.##.##.', '......#....G'],
  ['S..~~~~.....', '.#.~##~.###.', '.#.~~~~...#.', '.#####.##.#.', '...~~~.#..#.', '.#.~#~.#.##.', '.#.~~~.....G'],
  ['S...........', '............', '...######...', '........#...', '..#.....#...', '..#.........', '..#........G'],
];

export type Algoritma = 'bfs' | 'dfs' | 'ucs' | 'acgozlu' | 'astar';
export type Hucre = readonly [number, number];

export interface AramaKaydi {
  // Açılan hücre ve o anda sınırda bekleyen hücreler, açılan hücrenin işlenmesinden sonra.
  readonly acilan: Hucre;
  readonly sinir: readonly Hucre[];
  // O ana kadar bulunan en iyi yol maliyetleri.
  readonly g: ReadonlyMap<string, number>;
}

export interface AramaSonucu {
  readonly kayitlar: readonly AramaKaydi[];
  readonly yol: readonly Hucre[];
  readonly maliyet: number;
}

const anahtar = (h: Hucre) => `${h[0]},${h[1]}`;
const KOMSU: readonly Hucre[] = [
  [-1, 0],
  [0, 1],
  [1, 0],
  [0, -1],
];

export function bul(harita: readonly string[], harf: string): Hucre {
  for (let r = 0; r < harita.length; r++) {
    const c = (harita[r] ?? '').indexOf(harf);
    if (c >= 0) return [r, c];
  }
  throw new Error(`Haritada ${harf} yok`);
}

export const maliyetOf = (harita: readonly string[], h: Hucre): number => ((harita[h[0]] ?? '')[h[1]] === '~' ? 3 : 1);
export const manhattan = (a: Hucre, b: Hucre): number => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);

function komsular(harita: readonly string[], h: Hucre): Hucre[] {
  const out: Hucre[] = [];
  for (const [dr, dc] of KOMSU) {
    const r = h[0] + dr;
    const c = h[1] + dc;
    const satir = harita[r];
    if (satir !== undefined && c >= 0 && c < satir.length && satir[c] !== '#') out.push([r, c]);
  }
  return out;
}

function yolOf(ebeveyn: Map<string, Hucre>, hedef: Hucre): Hucre[] {
  const yol: Hucre[] = [hedef];
  let k = ebeveyn.get(anahtar(hedef));
  while (k) {
    yol.unshift(k);
    k = ebeveyn.get(anahtar(k));
  }
  return yol;
}

export function ara(harita: readonly string[], algoritma: Algoritma): AramaSonucu {
  const S = bul(harita, 'S');
  const G = bul(harita, 'G');
  const kayitlar: AramaKaydi[] = [];
  const ebeveyn = new Map<string, Hucre>();
  const g = new Map<string, number>([[anahtar(S), 0]]);
  const bitir = (): AramaSonucu => {
    const yol = yolOf(ebeveyn, G);
    return { kayitlar, yol, maliyet: yol.slice(1).reduce((t, h) => t + maliyetOf(harita, h), 0) };
  };

  if (algoritma === 'bfs') {
    const kuyruk: Hucre[] = [S];
    const gorulen = new Set([anahtar(S)]);
    while (kuyruk.length) {
      const h = kuyruk.shift() as Hucre;
      if (anahtar(h) !== anahtar(G)) {
        for (const k of komsular(harita, h)) {
          if (gorulen.has(anahtar(k))) continue;
          gorulen.add(anahtar(k));
          ebeveyn.set(anahtar(k), h);
          g.set(anahtar(k), (g.get(anahtar(h)) ?? 0) + 1);
          kuyruk.push(k);
        }
      }
      kayitlar.push({ acilan: h, sinir: [...kuyruk], g: new Map(g) });
      if (anahtar(h) === anahtar(G)) return bitir();
    }
    return bitir();
  }

  if (algoritma === 'dfs') {
    const yigin: Hucre[] = [S];
    const kapali = new Set<string>();
    while (yigin.length) {
      const h = yigin.pop() as Hucre;
      if (kapali.has(anahtar(h))) continue;
      kapali.add(anahtar(h));
      if (anahtar(h) !== anahtar(G)) {
        for (const k of komsular(harita, h)) {
          if (kapali.has(anahtar(k))) continue;
          ebeveyn.set(anahtar(k), h);
          g.set(anahtar(k), (g.get(anahtar(h)) ?? 0) + 1);
          yigin.push(k);
        }
      }
      kayitlar.push({ acilan: h, sinir: yigin.filter((k) => !kapali.has(anahtar(k))), g: new Map(g) });
      if (anahtar(h) === anahtar(G)) return bitir();
    }
    return bitir();
  }

  // Öncelikli kuyruk: (öncelik, sıra) en küçük olan çıkar. Küçük ızgarada dizide arama yeterli.
  const oncelik = (h: Hucre, yeniG: number) =>
    algoritma === 'ucs' ? yeniG : algoritma === 'acgozlu' ? manhattan(h, G) : yeniG + manhattan(h, G);
  const kuyruk: { p: number; s: number; h: Hucre }[] = [{ p: oncelik(S, 0), s: 0, h: S }];
  let sayac = 1;
  const kapali = new Set<string>();
  while (kuyruk.length) {
    let en = 0;
    kuyruk.forEach((e, i) => {
      const b = kuyruk[en];
      if (b && (e.p < b.p || (e.p === b.p && e.s < b.s))) en = i;
    });
    const { h } = kuyruk.splice(en, 1)[0] as { h: Hucre };
    if (kapali.has(anahtar(h))) continue;
    kapali.add(anahtar(h));
    if (anahtar(h) !== anahtar(G)) {
      for (const k of komsular(harita, h)) {
        if (kapali.has(anahtar(k))) continue;
        const yeniG = (g.get(anahtar(h)) ?? 0) + maliyetOf(harita, k);
        if (yeniG < (g.get(anahtar(k)) ?? Infinity)) {
          g.set(anahtar(k), yeniG);
          ebeveyn.set(anahtar(k), h);
          kuyruk.push({ p: oncelik(k, yeniG), s: sayac++, h: k });
        }
      }
    }
    const bekleyen = new Map<string, Hucre>();
    for (const e of kuyruk) if (!kapali.has(anahtar(e.h))) bekleyen.set(anahtar(e.h), e.h);
    kayitlar.push({ acilan: h, sinir: [...bekleyen.values()], g: new Map(g) });
    if (anahtar(h) === anahtar(G)) return bitir();
  }
  return bitir();
}
