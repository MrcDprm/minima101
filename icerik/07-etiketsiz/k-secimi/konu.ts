import type { StatePatch, Step } from '@root101/cekirdek';
import { KAFE, yayilmis } from '@/lib/etiketsiz-veri.ts';
import { konuTanimla, type Uretim } from '@/lib/konu.ts';
import { dirsek, enIyiKmeans, enIyiSiluet, siluet, siluetNoktasi } from '@/lib/kumeleme.ts';

// Denenen küme sayıları: 1'den 8'e. Siluet tek kümede tanımsız, 2'den başlar.
export const K_EN_FAZLA = 8;
// Siluetin adım adım anlatıldığı müşteri.
export const ANLATILAN = 0;

export function hesapla(g: Readonly<Record<string, number>>) {
  const yayilim = g['yayilim'] ?? 1;
  const p = yayilmis(KAFE, yayilim);
  const cozum = Array.from({ length: K_EN_FAZLA }, (_, i) => enIyiKmeans(p, i + 1));
  const W = cozum.map((c) => c.kareler);
  const S = cozum.slice(1).map((c) => siluet(p, c.atama).ort);
  const d = dirsek(W);
  const e = enIyiSiluet(S);
  const n = siluetNoktasi(p, cozum[d - 1]!.atama, ANLATILAN);
  return { yayilim, W, S, d, e, n };
}

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const h = hesapla(girdi);
  const yMaxW = h.W[0]! * 1.15;
  const wCubuk = (k: number, vurgu = 0) => ({ x: k, h: h.W[k - 1]!, ust: h.W[k - 1]!, vurgu });
  const sCubuk = (k: number, vurgu = 0) => ({ x: k, h: Math.max(0, h.S[k - 2]!), ust: h.S[k - 2]!, vurgu });
  const cubuklar = (f: (k: number) => Record<string, number>, bas = 1): StatePatch =>
    Object.fromEntries(Array.from({ length: K_EN_FAZLA - bas + 1 }, (_, i) => [`cubuk-${bas + i}`, f(bas + i)]));

  const steps: Step[] = [
    { id: 'bir', duration: 800, patch: { 'cubuk-1': wCubuk(1) } },
    { id: 'cubuklar', duration: 1100, patch: cubuklar((k) => wCubuk(k)) },
    { id: 'dirsek', duration: 900, patch: cubuklar((k) => wCubuk(k, k === h.d ? 1 : 0)) },
    { id: 'nokta', duration: 900 },
    {
      id: 'siluet',
      duration: 1100,
      patch: { grafik: { xMin: 2, xMax: K_EN_FAZLA, yMax: 1, xEtiket: 'kEkseni' }, 'cubuk-1': null, ...cubuklar((k) => sCubuk(k, k === h.e ? 1 : 0), 2) },
    },
    {
      id: h.d === h.e ? 'ayni' : 'farkli',
      duration: 900,
      patch: cubuklar((k) => sCubuk(k, k === h.e ? 1 : k === h.d ? 0.5 : 0), 2),
    },
  ];
  const deger = { d: h.d, e: h.e, w1: h.W[0]!, wd: h.W[h.d - 1]!, sEn: h.S[h.e - 2]!, a: h.n.a, b: h.n.b, s: h.n.s, no: ANLATILAN + 1 };
  return {
    timeline: { initial: { grafik: { xMin: 1, xMax: K_EN_FAZLA, yMax: yMaxW, xEtiket: 'kEkseni' }, deger, hesap: {} }, steps },
    ...(h.yayilim >= 2.5 ? { uyari: 'karisik' } : {}),
  };
}

export default konuTanimla({
  unite: 'etiketsiz',
  slug: 'k-secimi',
  sira: 3,
  sahne: { tur: 'grafik' },
  onKosul: ['etiketsiz/k-means'],
  ilgili: ['etiketsiz/hiyerarsik', 'etiketsiz/dbscan'],
  girdiler: [{ id: 'yayilim', min: 0.25, max: 3, adim: 0.25, varsayilan: 1 }],
  uret,
  defter: {
    hesapla: (g) => {
      const h = hesapla(g);
      return [...h.W, ...h.S, h.d, h.e, h.n.a, h.n.b, h.n.s];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'W, A = {}, {}',
        'for k in range(1, 9):',
        '    A[k], W[k] = kmeans(M, k)',
        '',
        'def dirsek(W):',
        '    a, z = W[1], W[8]',
        '    def bosluk(k):',
        '        d = a + (z - a) * (k - 1) / 7',
        '        return d - W[k]',
        '    return max(W, key=bosluk)',
        'print(dirsek(W))',
        '',
        'def uye(atama, c):',
        '    return [j for j in range(n)',
        '            if atama[j] == c]',
        '',
        'def ort(i, J):',
        '    return mean(math.dist(M[i], M[j])',
        '                for j in J)',
        '',
        'def siluet(atama):',
        '    s = []',
        '    for i, c in enumerate(atama):',
        '        J = [j for j in uye(atama, c)',
        '             if j != i]',
        '        if not J:',
        '            s.append(0)',
        '            continue',
        '        a = ort(i, J)',
        '        b = min(ort(i, uye(atama, e))',
        '                for e in set(atama)',
        '                if e != c)',
        '        s.append((b - a) / max(a, b))',
        '    return mean(s)',
        '',
        'for k in range(2, 9):',
        '    print(k, siluet(A[k]))',
      ],
      isaret: {
        bir: [1, 2, 3],
        cubuklar: [1, 2, 3],
        dirsek: [5, 6, 7, 8, 9, 10, 11],
        nokta: [21, 22, 23, 24, 25, 29, 30, 31, 32, 33],
        siluet: [34, 36, 37],
        ayni: [11, 36, 37],
        farkli: [11, 36, 37],
      },
    },
    kutuphane: {
      kutuphane: 'scikit-learn',
      satirlar: [
        'from sklearn.cluster import KMeans',
        'from sklearn.metrics import \\',
        '    silhouette_score',
        '',
        'X = np.array(M)',
        'for k in range(1, 9):',
        '    m = KMeans(n_clusters=k,',
        '               n_init=10).fit(X)',
        '    print(k, m.inertia_)',
        '    if k > 1:',
        '        print(silhouette_score(',
        '            X, m.labels_))',
      ],
      isaret: { bir: [6, 7, 8, 9], cubuklar: [6, 7, 8, 9], dirsek: [9], nokta: [11, 12], siluet: [10, 11, 12], ayni: [9, 11, 12], farkli: [9, 11, 12] },
    },
  },
});
