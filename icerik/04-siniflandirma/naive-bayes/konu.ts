import type { Step } from '@root101/cekirdek';
import { konuTanimla, type Uretim } from '@/lib/konu.ts';
import { EKSEN2, gunAletleri, gunGirdileri, gunlerOf, gunYamasi, naiveBayes, sorguAleti, sorguGirdileri, zeminOf } from '@/lib/siniflandirma.ts';

export function hesapla(g: Readonly<Record<string, number>>) {
  const d = gunlerOf(g);
  const [qx, qy] = [g['qx'] ?? 26, g['qy'] ?? 6];
  const nb = naiveBayes(d);
  const p1 = nb.p1(qx, qy);
  return { d, qx, qy, nb, p1, sinif: p1 >= 0.5 ? 1 : 0 };
}

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const h = hesapla(girdi);
  const [s0, s1] = h.nb.siniflar;
  const elips = (k: typeof s0, renk: string, kat: number, opacity = 1) => ({ x: k.mx, y: k.my, rx: kat * Math.sqrt(k.vx), ry: kat * Math.sqrt(k.vy), renk, opacity });
  const deger = { p1: h.p1, sinif: h.sinif };
  const hesap = {
    onsel1: s1.onsel,
    onsel0: s0.onsel,
    n1: s1.n,
    n0: s0.n,
    mx1: s1.mx,
    my1: s1.my,
    mx0: s0.mx,
    my0: s0.my,
    sx1: Math.sqrt(s1.vx),
    sx0: Math.sqrt(s0.vx),
    qx: h.qx,
    qy: h.qy,
    p0: 1 - h.p1,
  };
  const steps: Step[] = [
    { id: 'gunler', duration: 800, patch: gunYamasi(h.d) },
    { id: 'onsel', duration: 500 },
    {
      id: 'ortalama',
      duration: 900,
      patch: { 'nokta-m1': { x: s1.mx, y: s1.my, renk: 'rota', bos: 1 }, 'nokta-m0': { x: s0.mx, y: s0.my, renk: 'gol', bos: 1, sekil: 'kare' } },
    },
    { id: 'dagilim', duration: 1000, patch: { 'elips-1a': elips(s1, 'rota', 1), 'elips-0a': elips(s0, 'gol', 1), 'elips-1b': elips(s1, 'rota', 2, 0.5), 'elips-0b': elips(s0, 'gol', 2, 0.5) } },
    { id: 'bagimsiz', duration: 500 },
    { id: 'sorgu', duration: 900, patch: { 'nokta-sorgu': { x: h.qx, y: h.qy, renk: h.sinif === 1 ? 'rota' : 'gol', sekil: h.sinif === 1 ? 'daire' : 'kare' } } },
    { id: 'bolge', duration: 900, patch: { zemin: zeminOf(EKSEN2, (x, y) => (h.nb.p1(x, y) >= 0.5 ? 1 : 0)) } },
    { id: 'ozet', duration: 500 },
  ];
  return { timeline: { initial: { deger, hesap }, steps } };
}

export default konuTanimla({
  unite: 'siniflandirma',
  slug: 'naive-bayes',
  sira: 4,
  sahne: { tur: 'veri', veri: EKSEN2 },
  onKosul: ['matematik/olasilik', 'matematik/dagilimlar'],
  ilgili: ['siniflandirma/knn', 'siniflandirma/lojistik-regresyon'],
  girdiler: [...sorguGirdileri(), ...gunGirdileri()],
  aletler: [sorguAleti(), ...gunAletleri()],
  uret,
  defter: {
    hesapla: (g) => {
      const h = hesapla(g);
      const [s0, s1] = h.nb.siniflar;
      return [h.p1, s1.mx, s1.my, s1.vx, s1.vy, s0.mx, s0.my, s0.vx, s0.vy];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'import math',
        '',
        'def yogunluk(v, m, s2):',
        '    return math.exp(-(v - m) ** 2',
        '        / (2 * s2)) / math.sqrt(',
        '        2 * math.pi * s2)',
        '',
        'def puan(c, x, y):',
        '    o, mx, my, vx, vy = siniflar[c]',
        '    return (o * yogunluk(x, mx, vx)',
        '              * yogunluk(y, my, vy))',
        '',
        'a = puan(0, {qx}, {qy})',
        'b = puan(1, {qx}, {qy})',
        'print(b / (a + b))',
      ],
      isaret: { gunler: [9], onsel: [10], ortalama: [9], dagilim: [3, 4, 5, 6], bagimsiz: [10, 11], sorgu: [13, 14, 15], bolge: [13, 14, 15], ozet: [8, 9, 10, 11] },
    },
    kutuphane: {
      kutuphane: 'scikit-learn',
      satirlar: [
        'from sklearn.naive_bayes import \\',
        '    GaussianNB',
        '',
        'model = GaussianNB()',
        'model.fit(X, s)',
        'p = model.predict_proba(',
        '    [[{qx}, {qy}]])',
        'print(p[0, 1])',
      ],
      isaret: { gunler: [5], onsel: [5], ortalama: [5], dagilim: [5], bagimsiz: [4], sorgu: [6, 7, 8], bolge: [6, 7], ozet: [5, 6, 7, 8] },
    },
  },
});
