import type { StatePatch, Step } from '@root101/cekirdek';
import { EKSEN_KAFE, KAFE, noktaAletleri, noktaGirdileri, noktaId, noktalarOf } from '@/lib/etiketsiz-veri.ts';
import { konuTanimla, type Uretim } from '@/lib/konu.ts';
import { baglantiliGruplar, enYalniz, komsular, kumeRengi, uzaklik } from '@/lib/kumeleme.ts';

const N = KAFE.x.length;

export function hesapla(g: Readonly<Record<string, number>>) {
  const p = noktalarOf(KAFE, g);
  const a = Math.min(N, Math.max(1, Math.round(g['a'] ?? 2))) - 1;
  const b = Math.min(N, Math.max(1, Math.round(g['b'] ?? 3))) - 1;
  const r = g['r'] ?? 2;
  const yakin = komsular(p, a, r).filter((j) => j !== a);
  const gruplar = baglantiliGruplar(p, r);
  const yalniz = enYalniz(p);
  return { p, a, b, r, uzak: uzaklik(p[a]!, p[b]!), yakin, gruplar, yalniz };
}

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const h = hesapla(girdi);
  // Noktaların rengi: verilmeyen nokta mürekkep.
  const renkler = (renk: (i: number) => string, opacity = 1): StatePatch =>
    Object.fromEntries(h.p.map(([x, y], i) => [noktaId(KAFE, i), { x, y, renk: renk(i), opacity }]));
  const murekkep = () => 'murekkep';

  // Bağlar: uzaklığı r'den küçük ya da eşit olan her nokta çifti. Renkli gruplar: en az iki noktalı en büyük dört grup.
  const baglar: Record<string, Record<string, number | string>> = {};
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < i; j++) {
      if (uzaklik(h.p[i]!, h.p[j]!) <= h.r + 1e-9) baglar[`parca-bag${j}-${i}`] = { x0: h.p[j]![0], y0: h.p[j]![1], x: h.p[i]![0], y: h.p[i]![1], renk: 'murekkep', kesik: 0, opacity: 0.55 };
    }
  }
  const bagYok = Object.fromEntries(Object.keys(baglar).map((id) => [id, null]));
  const renkliGrup = h.gruplar.sirali.slice(0, 4).filter((g) => g.length >= 2);
  const grupRengi = (i: number) => {
    const s = renkliGrup.findIndex((g) => g.includes(i));
    return s < 0 ? 'murekkep' : kumeRengi(s);
  };

  const y = h.yalniz;
  const steps: Step[] = [
    { id: 'veri', duration: 700, patch: renkler(murekkep) },
    {
      id: 'uzaklik',
      duration: 900,
      patch: {
        ...renkler((i) => (i === h.a || i === h.b ? 'rota' : 'murekkep')),
        'parca-ab': { x0: h.p[h.a]![0], y0: h.p[h.a]![1], x: h.p[h.b]![0], y: h.p[h.b]![1], renk: 'rota', kesik: 1, etiket: 'uzaklik' },
      },
    },
    {
      id: 'komsuluk',
      duration: 900,
      patch: {
        ...renkler((i) => (i === h.a ? 'rota' : h.yakin.includes(i) ? 'gol' : 'murekkep')),
        'parca-ab': null,
        'elips-a': { x: h.p[h.a]![0], y: h.p[h.a]![1], rx: h.r, ry: h.r, renk: 'rota' },
      },
    },
    { id: 'baglar', duration: 1100, patch: { ...renkler(grupRengi), 'elips-a': null, ...baglar } },
    {
      id: 'aykiri',
      duration: 900,
      patch: {
        ...renkler((i) => (i === y.i ? 'rota' : 'murekkep')),
        ...bagYok,
        'parca-yalniz': { x0: h.p[y.i]![0], y0: h.p[y.i]![1], x: h.p[y.j]![0], y: h.p[y.j]![1], renk: 'rota', kesik: 1, etiket: 'yalnizlik' },
      },
    },
    { id: 'olcek', duration: 600, patch: { ...renkler(murekkep), 'parca-yalniz': null } },
    { id: 'ozet', duration: 600, patch: renkler(grupRengi) },
  ];
  const deger = { a: h.a + 1, b: h.b + 1, r: h.r, komsu: h.yakin.length, grup: h.gruplar.sayi, renkli: renkliGrup.length, yalnizNo: y.i + 1, n: N };
  const hesap = { uzak: h.uzak, yalnizUzak: y.d };
  return { timeline: { initial: { deger, hesap }, steps }, ...(h.a === h.b ? { uyari: 'ayni' } : {}) };
}

export default konuTanimla({
  unite: 'etiketsiz',
  slug: 'etiketsiz-veri',
  sira: 1,
  sahne: { tur: 'veri', veri: EKSEN_KAFE },
  onKosul: ['siniflandirma/knn', 'matematik/vektor'],
  ilgili: ['etiketsiz/k-means', 'etiketsiz/dbscan'],
  girdiler: [
    { id: 'a', min: 1, max: N, adim: 1, varsayilan: 2 },
    { id: 'b', min: 1, max: N, adim: 1, varsayilan: 3 },
    { id: 'r', min: 0.5, max: 6, adim: 0.5, varsayilan: 2 },
    ...noktaGirdileri(KAFE),
  ],
  aletler: noktaAletleri(KAFE),
  uret,
  defter: {
    hesapla: (g) => {
      const h = hesapla(g);
      return [h.uzak, h.yakin.length, h.gruplar.sayi, h.yalniz.i, h.yalniz.d];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'import math',
        '',
        'def uzak(i, j):',
        '    return math.dist(M[i], M[j])',
        '',
        'a, b = {a:t} - 1, {b:t} - 1',
        'print(uzak(a, b))',
        '',
        'r = {r}',
        'yakin = [j for j in range(n)',
        '         if uzak(a, j) <= r]',
        'print(len(yakin) - 1)',
        '',
        'grup = list(range(n))',
        'def kok(i):',
        '    while grup[i] != i:',
        '        i = grup[i]',
        '    return i',
        'for i in range(n):',
        '    for j in range(i):',
        '        if uzak(i, j) <= r:',
        '            grup[kok(i)] = kok(j)',
        'print(len({kok(i) for i in range(n)}))',
        '',
        'def yalnizlik(i):',
        '    d = [uzak(i, j) for j in range(n)',
        '         if j != i]',
        '    return min(d)',
        'en = max(range(n), key=yalnizlik)',
        'print(en + 1)',
      ],
      isaret: { veri: [6], uzaklik: [3, 4, 6, 7], komsuluk: [9, 10, 11, 12], baglar: [14, 15, 16, 17, 18, 19, 20, 21, 22, 23], aykiri: [25, 26, 27, 28, 29, 30], olcek: [3, 4], ozet: [23, 30] },
    },
    kutuphane: {
      kutuphane: 'scikit-learn',
      satirlar: [
        'from sklearn.neighbors import (',
        '    NearestNeighbors,',
        '    radius_neighbors_graph)',
        'from scipy.sparse.csgraph import \\',
        '    connected_components',
        '',
        'X = np.array(M)',
        'nn = NearestNeighbors(radius={r})',
        'nn.fit(X)',
        '_, yakin = nn.radius_neighbors(',
        '    X[[{a:t} - 1]])',
        'print(len(yakin[0]) - 1)',
        '',
        'G = radius_neighbors_graph(X, {r})',
        'print(connected_components(G)[0])',
        '',
        'nn = NearestNeighbors(n_neighbors=2)',
        'd, _ = nn.fit(X).kneighbors(X)',
        'print(d[:, 1].argmax() + 1)',
      ],
      isaret: { veri: [7], uzaklik: [7], komsuluk: [8, 9, 10, 11, 12], baglar: [14, 15], aykiri: [17, 18, 19], olcek: [7], ozet: [15, 19] },
    },
  },
});
