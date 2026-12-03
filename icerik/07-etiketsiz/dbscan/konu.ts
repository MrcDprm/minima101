import type { StatePatch, Step } from '@root101/cekirdek';
import { EKSEN_PARK, noktaAletleri, noktaGirdileri, noktaId, noktalarOf, PARK } from '@/lib/etiketsiz-veri.ts';
import { konuTanimla, type Uretim } from '@/lib/konu.ts';
import { dbscan, enIyiKmeans, enYakin, komsular, kumeRengi } from '@/lib/kumeleme.ts';
import { zeminOf } from '@/lib/siniflandirma.ts';

const N = PARK.x.length;

// k-means'in iki yolu kaç noktada yanlış böldüğü: iki küme adı iki yola iki yoldan biriyle eşlenir, az yanlış
// veren eşleme sayılır. Yolların dışındaki noktalar sayılmaz.
export function yanlisBolunen(atama: readonly number[]): number {
  const yolda = PARK.grup.flatMap((g, i) => (g >= 0 ? [i] : []));
  const ayni = yolda.filter((i) => atama[i] === PARK.grup[i]).length;
  return Math.min(ayni, yolda.length - ayni);
}

// İki yol iki ayrı küme olarak mı çıktı: her yolun bütün noktaları aynı kümede ve iki küme farklı.
export function yollarAyrildi(etiket: readonly number[]): boolean {
  const kumesi = (g: number) => [...new Set(PARK.grup.flatMap((v, i) => (v === g ? [etiket[i]!] : [])))];
  const [a, b] = [kumesi(0), kumesi(1)];
  return a.length === 1 && b.length === 1 && a[0]! >= 0 && b[0]! >= 0 && a[0] !== b[0];
}

// İki yol birleşti mi: iki yolun da noktasını içeren bir küme var. Tek küme her zaman birleşme demek değildir;
// ε küçükken tek küme bir yolun küçük bir parçası olabilir.
export function yollarBirlesti(etiket: readonly number[]): boolean {
  const kumeler = (g: number) => new Set(PARK.grup.flatMap((v, i) => (v === g && etiket[i]! >= 0 ? [etiket[i]!] : [])));
  const b = kumeler(1);
  return [...kumeler(0)].some((c) => b.has(c));
}

export function hesapla(g: Readonly<Record<string, number>>) {
  const p = noktalarOf(PARK, g);
  const eps = g['eps'] ?? 16;
  const minPts = Math.round(g['minPts'] ?? 3);
  const sec = Math.min(N, Math.max(1, Math.round(g['nokta'] ?? 8))) - 1;
  const d = dbscan(p, eps, minPts);
  const km = enIyiKmeans(p, 2);
  const komsu = komsular(p, sec, eps);
  const tur = d.cekirdek[sec] ? 'cekirdek' : d.etiket[sec]! >= 0 ? 'sinir' : 'gurultu';
  return { p, eps, minPts, sec, d, km, komsu, tur, yanlis: yanlisBolunen(km.atama) };
}

// Bir noktanın o adımdaki görünüşü; verilmeyen alan varsayılanında kalır: mürekkep, dolu, tam opak.
interface Stil {
  readonly renk?: string;
  readonly bos?: number;
  readonly opacity?: number;
}

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const h = hesapla(girdi);
  const noktalar = (stil: (i: number) => Stil): StatePatch =>
    Object.fromEntries(h.p.map(([x, y], i) => [noktaId(PARK, i), { x, y, renk: 'murekkep', bos: 0, opacity: 1, ...stil(i) }]));
  // Küme renkleri: çekirdek dolu, sınır noktası soluk; gürültü içi boş. Dördüncüden sonraki kümeler mürekkep.
  const kumeStili = (i: number): Stil => {
    const c = h.d.etiket[i]!;
    if (c < 0) return { renk: 'soluk', bos: 1 };
    return { renk: kumeRengi(c), opacity: h.d.cekirdek[i] ? 1 : 0.5 };
  };
  const merkezler = (m: readonly (readonly [number, number])[] | null): StatePatch =>
    Object.fromEntries([0, 1].map((c) => [`nokta-merkez${c}`, m ? { x: m[c]![0], y: m[c]![1], renk: kumeRengi(c), merkez: 1 } : null]));

  const sayac = {
    cekirdek: h.d.cekirdek.filter(Boolean).length,
    gurultu: h.d.etiket.filter((c) => c < 0).length,
    sinir: h.d.etiket.filter((c, i) => c >= 0 && !h.d.cekirdek[i]).length,
  };
  const son = yollarAyrildi(h.d.etiket) ? 'yollar' : h.d.kumeSayisi === 0 ? 'hic' : yollarBirlesti(h.d.etiket) ? 'tek' : 'cok';
  const steps: Step[] = [
    { id: 'veri', duration: 700, patch: noktalar(() => ({})) },
    {
      id: 'kmeans',
      duration: 1000,
      patch: { ...noktalar((i) => ({ renk: kumeRengi(h.km.atama[i]!) })), ...merkezler(h.km.merkezler), zemin: zeminOf(EKSEN_PARK, (x, y) => enYakin([x, y], h.km.merkezler)) },
    },
    {
      id: `secili-${h.tur}`,
      duration: 1000,
      patch: {
        ...noktalar((i) => (i === h.sec ? { renk: 'rota' } : h.komsu.includes(i) ? { renk: 'gol' } : {})),
        ...merkezler(null),
        zemin: null,
        'elips-eps': { x: h.p[h.sec]![0], y: h.p[h.sec]![1], rx: h.eps, ry: h.eps, renk: 'rota' },
      },
    },
    { id: 'cekirdekler', duration: 900, patch: { ...noktalar((i) => (h.d.cekirdek[i] ? {} : { bos: 1 })), 'elips-eps': null } },
    { id: 'kumeler', duration: 1100, patch: noktalar(kumeStili) },
    { id: 'gurultu', duration: 800, patch: noktalar((i) => (h.d.etiket[i]! < 0 ? { renk: 'rota' } : { ...kumeStili(i), opacity: 0.3 })) },
    { id: son, duration: 900, patch: noktalar(kumeStili) },
  ];
  const deger = { eps: h.eps, minPts: h.minPts, no: h.sec + 1, komsu: h.komsu.length, kume: h.d.kumeSayisi, yanlis: h.yanlis, ...sayac };
  return { timeline: { initial: { deger, hesap: {} }, steps }, ...(h.minPts === 2 ? { uyari: 'iki' } : {}) };
}

export default konuTanimla({
  unite: 'etiketsiz',
  slug: 'dbscan',
  sira: 5,
  sahne: { tur: 'veri', veri: EKSEN_PARK },
  onKosul: ['etiketsiz/k-means', 'etiketsiz/etiketsiz-veri'],
  ilgili: ['etiketsiz/hiyerarsik', 'etiketsiz/k-secimi'],
  girdiler: [
    { id: 'eps', min: 4, max: 40, adim: 1, varsayilan: 16 },
    { id: 'minPts', min: 2, max: 8, adim: 1, varsayilan: 3 },
    { id: 'nokta', min: 1, max: N, adim: 1, varsayilan: 8 },
    ...noktaGirdileri(PARK),
  ],
  aletler: noktaAletleri(PARK),
  uret,
  defter: {
    hesapla: (g) => {
      const h = hesapla(g);
      return [...h.d.etiket, ...h.d.cekirdek.map(Number), h.d.kumeSayisi, ...h.km.atama, h.yanlis, h.komsu.length];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'eps, minpts = {eps}, {minPts:t}',
        '',
        'def komsu(i):',
        '    return [j for j in range(n)',
        '            if math.dist(P[i], P[j])',
        '            <= eps]',
        '',
        'cekirdek = [len(komsu(i)) >= minpts',
        '            for i in range(n)]',
        'etiket = [-1] * n',
        '',
        'def buyut(i, c):',
        '    etiket[i] = c',
        '    kuyruk = [i]',
        '    while kuyruk:',
        '        j = kuyruk.pop(0)',
        '        for q in komsu(j):',
        '            if etiket[q] < 0:',
        '                etiket[q] = c',
        '                if cekirdek[q]:',
        '                    kuyruk.append(q)',
        '',
        'c = 0',
        'for i in range(n):',
        '    if cekirdek[i] and etiket[i] < 0:',
        '        buyut(i, c)',
        '        c += 1',
        'print(c, etiket)',
      ],
      isaret: {
        veri: [1],
        kmeans: [1],
        'secili-cekirdek': [3, 4, 5, 6, 8],
        'secili-sinir': [3, 4, 5, 6, 8],
        'secili-gurultu': [3, 4, 5, 6, 8],
        cekirdekler: [8, 9],
        kumeler: [12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 23, 24, 25, 26, 27],
        gurultu: [10, 18],
        yollar: [28],
        cok: [1, 28],
        tek: [1, 28],
        hic: [1, 8, 28],
      },
    },
    kutuphane: {
      kutuphane: 'scikit-learn',
      satirlar: [
        'from sklearn.cluster import (',
        '    DBSCAN, KMeans)',
        '',
        'X = np.array(P)',
        'km = KMeans(n_clusters=2, n_init=10)',
        'print(km.fit_predict(X))',
        '',
        'model = DBSCAN(eps={eps},',
        '               min_samples={minPts:t})',
        'model.fit(X)',
        'print(model.core_sample_indices_)',
        'print(model.labels_)',
      ],
      isaret: {
        veri: [4],
        kmeans: [5, 6],
        'secili-cekirdek': [8, 9],
        'secili-sinir': [8, 9],
        'secili-gurultu': [8, 9],
        cekirdekler: [10, 11],
        kumeler: [10, 12],
        gurultu: [12],
        yollar: [12],
        cok: [8, 12],
        tek: [8, 12],
        hic: [9, 12],
      },
    },
  },
});
