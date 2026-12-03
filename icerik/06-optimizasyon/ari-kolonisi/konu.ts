import type { Step } from '@root101/cekirdek';
import { konuTanimla, type Uretim } from '@/lib/konu.ts';
import { ajanlar, ARI, ariKolonisi, bitis, enBuyukSira, yuzeyOf } from '@/lib/suru.ts';
import { YUZEY_ADLARI, yukseklik } from '@/lib/yuzey.ts';

// Sahnede durulan turlar; ilk tur ayrıntılı anlatılır.
export const ANLAR = [1, 5, 10, 20, 40] as const;

export function hesapla(g: Readonly<Record<string, number>>) {
  const ad = yuzeyOf(g['yuzey'], 2);
  const limit = Math.round(g['limit'] ?? 10);
  const tohum = Math.round(g['tohum'] ?? 1);
  return { ad, limit, tohum, ...ariKolonisi(ad, limit, tohum) };
}

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const h = hesapla(girdi);
  const f = (k: { x: number; y: number }) => yukseklik(h.ad, k.x, k.y);
  const tur = (n: number) => h.turlar[n - 1] ?? h.baslangic;
  const son = tur(ARI.tur);
  const bitisi = bitis(h.ad, h.baslangic.enIyi, h.turlar.map((t) => t.enIyi));
  const kasifTur = h.turlar.findIndex((t) => t.kasif !== null) + 1;
  const kasifSayisi = (n: number) => h.turlar.slice(0, n).filter((t) => t.kasif).length;
  const yazilar = {
    'yazi-tur': { x: 344, y: 230, etiket: 'tur' },
    'yazi-deger': { x: 344, y: 256, etiket: 'enIyi' },
  };

  // Anlatılan işçi: adayı kabul edilen ilk işçi; hiçbiri kabul edilmediyse ilk işçi.
  const isci = h.isciler.find((a) => a.kabul) ?? h.isciler[0];
  const p = h.olasiliklar;
  const enOlasi = enBuyukSira(p);

  const steps: Step[] = [{ id: 'kaynaklar', duration: 600 }];
  if (isci) {
    steps.push({
      id: isci.kabul ? 'isci' : 'ret',
      duration: 1100,
      patch: {
        [`ajan-${isci.kaynak}`]: { vurgu: 1 },
        'ajan-aday': { x: isci.aday.x, y: isci.aday.y, renk: 'gol', vurgu: 0, opacity: 0.85 },
        'iz-aday': { x1: isci.once.x, y1: isci.once.y, x2: isci.aday.x, y2: isci.aday.y },
        deger: { fKaynak: f(isci.once), fAday: f(isci.aday), kabulSayisi: h.isciler.filter((a) => a.kabul).length },
      },
    });
  }
  steps.push({
    id: 'gozcu',
    duration: 1000,
    patch: {
      'ajan-aday': null,
      'iz-aday': null,
      ...ajanlar(h.isciSonrasi, (i) => (i === enOlasi ? { vurgu: 1 } : {})),
      deger: { pEnBuyuk: p[enOlasi] ?? 0, pEnKucuk: Math.min(...p) },
    },
  });

  let oncekiAn = 0;
  ANLAR.forEach((n, i) => {
    const kasif = h.turlar[kasifTur - 1]?.kasif;
    if (kasif && kasifTur > oncekiAn && kasifTur <= n) {
      steps.push({
        id: 'kasif',
        duration: 1100,
        patch: {
          ...ajanlar(tur(kasifTur).kaynaklar, (j) => (j === kasif.sira ? { vurgu: 1 } : {})),
          'ajan-eski': { x: kasif.eski.x, y: kasif.eski.y, renk: 'gol', vurgu: 0, opacity: 0.6 },
          'iz-kasif': { x1: kasif.eski.x, y1: kasif.eski.y, x2: kasif.yeni.x, y2: kasif.yeni.y },
          deger: { kasifTur, limit: h.limit, fEski: f(kasif.eski), fYeni: f(kasif.yeni) },
        },
      });
    }
    const t = tur(n);
    steps.push({
      id: `tur@${i + 1}`,
      duration: 1000,
      patch: {
        'ajan-eski': null,
        'iz-kasif': null,
        ...ajanlar(t.kaynaklar),
        'en-iyi': { x: t.enIyi.x, y: t.enIyi.y },
        [`nokta-${i + 1}`]: { i: n, deger: t.enIyiDeger },
        ...(i === 0 ? yazilar : {}),
        deger: { tur: n, enIyiDeger: t.enIyiDeger, kasifSayisi: kasifSayisi(n) },
      },
    });
    oncekiAn = n;
  });
  steps.push({
    id: bitisi.id,
    duration: 700,
    patch: { deger: { tur: ARI.tur, enIyiDeger: son.enIyiDeger, bulundugu: bitisi.bulundugu, kasifSayisi: kasifSayisi(ARI.tur) } },
  });

  const uyari = h.limit <= 2 ? 'sabirsiz' : h.limit >= 40 ? 'inatci' : undefined;
  return {
    timeline: {
      initial: {
        yuzey: { ad: h.ad },
        tepe: { opacity: 1 },
        ...ajanlar(h.baslangic.kaynaklar),
        grafik: { n: ARI.tur },
        'nokta-0': { i: 0, deger: h.baslangic.enIyiDeger },
        deger: { tur: 0, enIyiDeger: h.baslangic.enIyiDeger },
        hesap: { limit: h.limit, kaynak: ARI.kaynak },
      },
      steps,
    },
    ...(uyari ? { uyari } : {}),
  };
}

export default konuTanimla({
  unite: 'optimizasyon',
  slug: 'ari-kolonisi',
  sira: 10,
  sahne: { tur: 'yuzey', yuzeyler: YUZEY_ADLARI },
  onKosul: ['optimizasyon/tepe-tirmanma', 'optimizasyon/secim'],
  ilgili: ['optimizasyon/parcacik-surusu', 'optimizasyon/karinca-kolonisi', 'optimizasyon/gri-kurt'],
  girdiler: [
    { id: 'yuzey', min: 1, max: 3, adim: 1, varsayilan: 2 },
    { id: 'limit', min: 0, max: 50, adim: 1, varsayilan: 10 },
    { id: 'tohum', min: 1, max: 99, adim: 1, varsayilan: 1 },
  ],
  uret,
  defter: {
    hesapla: (g) => {
      const h = hesapla(g);
      const son = h.turlar[h.turlar.length - 1] ?? h.baslangic;
      return [
        ...h.baslangic.kaynaklar.flatMap((k) => [k.x, k.y]),
        ...h.turlar.map((t) => t.enIyiDeger),
        ...h.turlar.map((t) => t.kasif?.sira ?? -1),
        son.enIyi.x,
        son.enIyi.y,
        ...son.kaynaklar.flatMap((k) => [k.x, k.y]),
      ];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'import random',
        '# f(p): p noktasının yüksekliği',
        "# k(v): v'yi −5 ile 5 arasına çeker",
        '',
        'random.seed({tohum:t})',
        'limit = {limit:t}',
        'K = [[random.uniform(-5, 5)',
        '      for _ in range(2)]',
        '     for _ in range(10)]',
        'deneme = [0] * 10',
        '',
        'def komsu(i):',
        '    j = random.randrange(2)',
        '    m = random.randrange(9)',
        '    m += m >= i',
        '    fi = random.uniform(-1, 1)',
        '    v = K[i][:]',
        '    x = v[j]',
        '    v[j] = k(x + fi * (x - K[m][j]))',
        '    if f(v) > f(K[i]):',
        '        K[i], deneme[i] = v, 0',
        '    else:',
        '        deneme[i] += 1',
        '',
        'en_iyi = max(K, key=f)',
        'for tur in range(40):',
        '    for i in range(10):',
        '        komsu(i)',
        '    w = [f(p) for p in K]',
        '    for _ in range(10):',
        '        i = random.choices(',
        '            range(10), w)[0]',
        '        komsu(i)',
        '    en_iyi = max(K + [en_iyi], key=f)',
        '    i = deneme.index(max(deneme))',
        '    if deneme[i] > limit:',
        '        K[i] = [random.uniform(-5, 5)',
        '                for _ in range(2)]',
        '        deneme[i] = 0',
        'print(en_iyi, f(en_iyi))',
      ],
      isaret: {
        kaynaklar: [5, 7, 8, 9, 10],
        isci: [12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 27, 28],
        ret: [12, 13, 14, 15, 16, 17, 18, 19, 22, 23, 27, 28],
        gozcu: [29, 30, 31, 32, 33],
        kasif: [35, 36, 37, 38, 39],
        tur: [26, 34],
        zirve: [40],
        yaklasti: [40],
        takildi: [40],
        bastan: [40],
      },
    },
    kutuphane: {
      kutuphane: 'MEALPY',
      satirlar: [
        'from mealpy import ABC, FloatVar',
        '# f(p): p noktasının yüksekliği',
        '',
        'problem = {',
        "    'obj_func': f,",
        "    'bounds': FloatVar(",
        '        lb=(-5.0, -5.0),',
        '        ub=(5.0, 5.0)),',
        "    'minmax': 'max',",
        '}',
        'model = ABC.OriginalABC(',
        '    epoch=40, pop_size=10,',
        '    n_limits={limit:t})',
        'en_iyi = model.solve(',
        '    problem, seed={tohum:t})',
        'print(en_iyi.solution,',
        '      en_iyi.target.fitness)',
      ],
      isaret: {
        kaynaklar: [6, 7, 8, 12],
        isci: [11],
        ret: [11],
        gozcu: [11],
        kasif: [13],
        tur: [12, 14, 15],
        zirve: [16, 17],
        yaklasti: [16, 17],
        takildi: [16, 17],
        bastan: [16, 17],
      },
    },
  },
});
