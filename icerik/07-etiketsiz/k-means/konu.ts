import type { StatePatch, Step } from '@root101/cekirdek';
import { EKSEN_KAFE, KAFE, noktaAletleri, noktaGirdileri, noktaId, noktalarOf } from '@/lib/etiketsiz-veri.ts';
import { konuTanimla, type Uretim } from '@/lib/konu.ts';
import { enIyiKmeans, enYakin, kmeans, kumeRengi, type Baslangic, type Nokta } from '@/lib/kumeleme.ts';
import { zeminOf } from '@/lib/siniflandirma.ts';

// Sahnede gösterilen en son tur; daha uzun süren bir çalıştırmanın son hali bitiş adımında görünür.
export const GOSTERILEN_TUR = 8;
// Bilinen en iyi çözüm için k-means++ bu kadar tohumla denenir.
export const KARSILASTIRMA = 20;

export function hesapla(g: Readonly<Record<string, number>>) {
  const p = noktalarOf(KAFE, g);
  const k = Math.min(4, Math.max(1, Math.round(g['k'] ?? 3)));
  const yontem: Baslangic = Math.round(g['baslangic'] ?? 1) === 2 ? 'arti' : 'rastgele';
  const tohum = Math.round(g['tohum'] ?? 10);
  const s = kmeans(p, k, yontem, tohum);
  const enIyi = Math.min(enIyiKmeans(p, k, KARSILASTIRMA).kareler, s.kareler);
  const iyi = s.kareler <= enIyi * (1 + 1e-9) + 1e-9;
  return { p, k, yontem, tohum, s, enIyi, iyi };
}

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const h = hesapla(girdi);
  const noktalar = (atama: readonly number[] | null): StatePatch =>
    Object.fromEntries(h.p.map(([x, y], i) => [noktaId(KAFE, i), { x, y, renk: atama ? kumeRengi(atama[i] ?? 0) : 'murekkep' }]));
  const merkezler = (m: readonly Nokta[]): StatePatch =>
    Object.fromEntries(m.map(([x, y], c) => [`nokta-merkez${c}`, { x, y, renk: kumeRengi(c), merkez: 1 }]));
  const zemin = (m: readonly Nokta[]) => ({ zemin: zeminOf(EKSEN_KAFE, (x, y) => enYakin([x, y], m)) });
  // Merkezin bir turda kaydığı yol: kesik çizgi. Yolu olmayan merkezin çizgisi silinir.
  const yollar = (once: readonly Nokta[] | null, sonra: readonly Nokta[]): StatePatch =>
    Object.fromEntries(
      sonra.map((m, c) => {
        const o = once?.[c];
        return [`parca-yol${c}`, o && (o[0] !== m[0] || o[1] !== m[1]) ? { x0: o[0], y0: o[1], x: m[0], y: m[1], renk: 'murekkep', kesik: 1 } : null];
      }),
    );

  const ilk = h.s.ilk.map((i) => h.p[i]!);
  const t1 = h.s.turlar[0]!;
  const steps: Step[] = [
    { id: 'veri', duration: 700, patch: noktalar(null) },
    { id: h.yontem === 'arti' ? 'baslangic-arti' : 'baslangic-rastgele', duration: 900, patch: merkezler(ilk) },
    { id: 'ata', duration: 1000, patch: { ...noktalar(t1.atama), ...zemin(t1.once), deger: { kareler: t1.karelerOnce, degisen: t1.degisen } } },
    { id: 'guncelle', duration: 1000, patch: { ...merkezler(t1.sonra), ...yollar(t1.once, t1.sonra), ...zemin(t1.sonra), deger: { kareler: t1.karelerSonra } } },
  ];
  h.s.turlar.slice(1, GOSTERILEN_TUR).forEach((t, i) => {
    steps.push({
      id: `tur@${i + 2}`,
      duration: 900,
      patch: { ...noktalar(t.atama), ...merkezler(t.sonra), ...yollar(t.once, t.sonra), ...zemin(t.sonra), deger: { tur: i + 2, degisen: t.degisen, kareler: t.karelerSonra } },
    });
  });
  steps.push({
    id: h.iyi ? 'iyi' : 'yerel',
    duration: 900,
    patch: { ...noktalar(h.s.atama), ...merkezler(h.s.merkezler), ...yollar(null, h.s.merkezler), ...zemin(h.s.merkezler), deger: { kareler: h.s.kareler } },
  });

  const deger = { k: h.k, turSayisi: h.s.turlar.length, kareler: 0, degisen: 0, tur: 1, enIyi: h.enIyi };
  const bos = h.s.turlar.some((t) => t.bos);
  return { timeline: { initial: { deger, hesap: {} }, steps }, ...(bos ? { uyari: 'bos' } : {}) };
}

export default konuTanimla({
  unite: 'etiketsiz',
  slug: 'k-means',
  sira: 2,
  sahne: { tur: 'veri', veri: EKSEN_KAFE },
  onKosul: ['etiketsiz/etiketsiz-veri'],
  ilgili: ['etiketsiz/k-secimi', 'siniflandirma/knn'],
  girdiler: [
    { id: 'k', min: 1, max: 4, adim: 1, varsayilan: 3 },
    { id: 'baslangic', min: 1, max: 2, adim: 1, varsayilan: 1 },
    { id: 'tohum', min: 1, max: 99, adim: 1, varsayilan: 10 },
    ...noktaGirdileri(KAFE),
  ],
  aletler: noktaAletleri(KAFE),
  uret,
  defter: {
    hesapla: (g) => {
      const h = hesapla(g);
      return [...h.s.ilk, h.s.turlar.length, ...h.s.atama, ...h.s.merkezler.flat(), h.s.kareler, h.enIyi];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'import math, random',
        'from statistics import mean',
        '',
        'random.seed({tohum:t})',
        'k = {k:t}',
        'C = random.sample(M, k)',
        '',
        'def en_yakin(p):',
        '    d = [math.dist(p, c) for c in C]',
        '    return d.index(min(d))',
        '',
        'atama = None',
        'while True:',
        '    yeni = [en_yakin(p) for p in M]',
        '    if yeni == atama:',
        '        break',
        '    atama = yeni',
        '    for c in range(k):',
        '        uye = [M[i] for i in range(n)',
        '               if atama[i] == c]',
        '        if uye:',
        '            x, y = zip(*uye)',
        '            C[c] = (mean(x), mean(y))',
        '',
        'W = sum(math.dist(p, C[a]) ** 2',
        '        for p, a in zip(M, atama))',
        'print(W)',
      ],
      isaret: {
        veri: [5],
        'baslangic-rastgele': [4, 5, 6],
        'baslangic-arti': [4, 5],
        ata: [8, 9, 10, 14],
        guncelle: [18, 19, 20, 21, 22, 23],
        tur: [13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23],
        iyi: [15, 16, 25, 26, 27],
        yerel: [15, 16, 25, 26, 27],
      },
    },
    kutuphane: {
      kutuphane: 'scikit-learn',
      satirlar: [
        'from sklearn.cluster import KMeans',
        '',
        'X = np.array(M)',
        'model = KMeans(',
        '    n_clusters={k:t},',
        "    init='k-means++',",
        '    n_init=1,',
        '    random_state={tohum:t})',
        'model.fit(X)',
        'print(model.labels_)',
        'print(model.cluster_centers_)',
        'print(model.inertia_)',
      ],
      isaret: {
        veri: [3],
        'baslangic-rastgele': [5, 8],
        'baslangic-arti': [6, 7, 8],
        ata: [9, 10],
        guncelle: [9, 11],
        tur: [9],
        iyi: [10, 11, 12],
        yerel: [7, 12],
      },
    },
  },
});
