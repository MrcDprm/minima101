import type { StatePatch, Step } from '@root101/cekirdek';
import { konuTanimla, type Uretim } from '@/lib/konu.ts';
import { genelTepedeMi, TAVLAMA, tavla, topAleti, UYGUNLUK_ARAZISI, uygunluk, type TavlamaTuru } from '@/lib/yerel-arama.ts';

// Sahnede durulan turlar: ilk tur ayrıntılı anlatılır, sonra sıcaklık düştükçe bu turlarda topa bakılır.
export const ANLAR = [5, 10, 20, 40, 80] as const;
// İlk kötü kabul bu turdan sonra olursa ayrıca anlatılmaz; o zaman sıcaklık zaten düşmüştür.
const KOTU_SINIRI = 40;

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const x0 = girdi['x0'] ?? 3;
  const t0 = girdi['t0'] ?? 0.3;
  const tohum = Math.round(girdi['tohum'] ?? 11);
  const turlar = tavla(x0, t0, tohum);
  const tur = (n: number): TavlamaTuru => turlar[n - 1] ?? (turlar[0] as TavlamaTuru);
  const ilk = tur(1);
  const son = tur(TAVLAMA.tur);

  // Turun ayrıntısı: öneri, fark, olasılık. Top turdan önceki noktadadır; önerilen nokta ayrı bir işaret.
  const ayrinti = (t: TavlamaTuru) => {
    const once = t.tur === 1 ? x0 : tur(t.tur - 1).x;
    // dusus: kötü bir önerinin ne kadar alçak olduğu, artı işaretle; metinde çift eksi yazılmasın.
    return { tur: t.tur, sicaklik: t.sicaklik, once, fOnce: uygunluk(once), oneri: t.oneri, fOneri: uygunluk(t.oneri), fark: t.fark, dusus: -t.fark, olasilik: t.olasilik, x: t.x, fx: uygunluk(t.x) };
  };
  // Öneri topun durduğu yere düştüyse, örneğin kenarda sınıra kırpıldıysa, ayrı işaret çizilmez.
  const oneriIsareti = (t: TavlamaTuru): StatePatch => {
    const once = t.tur === 1 ? x0 : tur(t.tur - 1).x;
    return { 'isaret-oneri': t.oneri === once ? null : { w: t.oneri, renk: t.fark > 0 ? 'rota' : 'gol' } };
  };
  // İlk turun sonucu: fark sıfırsa öneri topun kendi noktasıdır, kabul edilse de top yerinden oynamaz.
  const ilkSonuc = ilk.fark === 0 ? 'ayni' : ilk.kabul ? (ilk.fark > 0 ? 'iyi' : 'kabul') : 'ret';

  const steps: Step[] = [
    { id: 'baslangic', duration: 500 },
    { id: 'oneri', patch: { ...oneriIsareti(ilk), deger: ayrinti(ilk), hesap: ayrinti(ilk) } },
    { id: ilkSonuc, duration: 800, patch: { top: { w: ilk.x }, 'isaret-oneri': null } },
  ];

  // İlk kez daha kötü bir öneri kabul edilen tur; ilk turdaysa zaten anlatıldı.
  const kotu = turlar.find((t) => t.tur > 1 && t.tur <= KOTU_SINIRI && t.fark < 0 && t.kabul);
  let izNo = 0;
  let oncekiAn = 1;
  ANLAR.forEach((an, i) => {
    if (kotu && kotu.tur > oncekiAn && kotu.tur <= an) {
      const once = tur(kotu.tur - 1).x;
      steps.push({ id: 'kotu', duration: 900, patch: { top: { w: once }, ...oneriIsareti(kotu), deger: ayrinti(kotu), hesap: ayrinti(kotu) } });
    }
    const t = tur(an);
    steps.push({
      id: `an@${i + 1}`,
      duration: 1000,
      patch: {
        top: { w: t.x },
        'isaret-oneri': null,
        [`iz-${izNo++}`]: { w: tur(oncekiAn).x },
        [`nokta-${i + 1}`]: { i: an, kayip: uygunluk(t.x) },
        deger: { ...ayrinti(t), enIyi: t.enIyi, fEnIyi: uygunluk(t.enIyi) },
        hesap: ayrinti(t),
      },
    });
    oncekiAn = an;
  });
  steps.push({
    id: genelTepedeMi(son.enIyi) ? 'zirve' : 'takildi',
    duration: 600,
    patch: { deger: { ...ayrinti(son), enIyi: son.enIyi, fEnIyi: uygunluk(son.enIyi) } },
  });

  const uyari = t0 <= 0.03 ? 'soguk' : t0 >= 0.8 ? 'sicak' : undefined;
  return {
    timeline: {
      initial: {
        top: { w: x0 },
        // Köşedeki grafiğin yatay ekseni tur numarası: noktalar 0, 5, 10, 20, 40 ve 80. turda durur.
        grafik: { n: TAVLAMA.tur, ust: 1.1 },
        'nokta-0': { i: 0, kayip: uygunluk(x0) },
        deger: { ...ayrinti(ilk), x: x0, fx: uygunluk(x0), sicaklik: t0 },
        // Başlangıçta henüz öneri yok: yalnızca x ve T anlamlı, öneriye bağlı değerler çizgiyle yazılır.
        hesap: { ...ayrinti(ilk), x: x0, fx: uygunluk(x0), sicaklik: t0, fOneri: '–', fark: '–', olasilik: '–' },
      },
      steps,
    },
    ...(uyari ? { uyari } : {}),
  };
}

export default konuTanimla({
  unite: 'optimizasyon',
  slug: 'tavlama',
  sira: 3,
  sahne: { tur: 'arazi', arazi: UYGUNLUK_ARAZISI },
  onKosul: ['optimizasyon/tepe-tirmanma'],
  ilgili: ['optimizasyon/genetik-algoritma', 'matematik/olasilik', 'derin-egitim/ogrenme-orani-plani'],
  girdiler: [
    { id: 'x0', min: 0, max: 10, adim: 0.1, varsayilan: 3 },
    { id: 't0', min: 0.01, max: 1, adim: 0.01, varsayilan: 0.3 },
    { id: 'tohum', min: 1, max: 99, adim: 1, varsayilan: 11 },
  ],
  aletler: [topAleti('x0', 3)],
  uret,
  defter: {
    hesapla: (g) => {
      const turlar = tavla(g['x0'] ?? 3, g['t0'] ?? 0.3, Math.round(g['tohum'] ?? 11));
      return [...turlar.map((t) => t.x), turlar[turlar.length - 1]?.enIyi ?? 0];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'import math',
        'import random',
        '# f: optimizasyon arazisi konusundaki',
        '',
        'random.seed({tohum:t})',
        'x, T = {x0}, {t0}',
        'en_iyi = x',
        'for tur in range(80):',
        '    y = x + random.gauss(0, 1.2)',
        '    y = min(10, max(0, y))',
        '    fark = f(y) - f(x)',
        '    if fark >= 0 or (random.random()',
        '            < math.exp(fark / T)):',
        '        x = y',
        '    en_iyi = max(en_iyi, x, key=f)',
        '    T *= 0.94',
        'print(en_iyi, f(en_iyi))',
      ],
      isaret: {
        baslangic: [5, 6, 7],
        oneri: [9, 10, 11],
        iyi: [12, 14],
        ayni: [10, 11, 12, 14],
        kabul: [12, 13, 14],
        ret: [12, 13],
        kotu: [11, 12, 13, 14],
        an: [8, 15, 16],
        zirve: [17],
        takildi: [17],
      },
    },
    kutuphane: {
      kutuphane: 'SciPy',
      satirlar: [
        'from scipy.optimize import (',
        '    dual_annealing)',
        '# f: optimizasyon arazisi konusundaki',
        '',
        'sonuc = dual_annealing(',
        '    lambda x: -f(x[0]),',
        '    bounds=[(0, 10)],',
        '    x0=[{x0}],',
        '    seed={tohum:t})',
        'print(sonuc.x[0], -sonuc.fun)',
      ],
      isaret: { baslangic: [8, 9], oneri: [5, 6], iyi: [5], ayni: [5, 7], kabul: [5], ret: [5], kotu: [5], an: [5, 6, 7], zirve: [10], takildi: [10] },
    },
  },
});
