import type { StatePatch, Step } from '@root101/cekirdek';
import { konuTanimla, type Uretim } from '@/lib/konu.ts';
import { agacKur, agacSinif, EKSEN2, gunAletleri, gunGirdileri, gunlerOf, gunYamasi, icDugumler, sorguAleti, sorguGirdileri, yaprakSayisi, zeminOf, type Dugum } from '@/lib/siniflandirma.ts';

export function hesapla(g: Readonly<Record<string, number>>) {
  const d = gunlerOf(g);
  const derinlik = Math.min(4, Math.max(1, Math.round(g['derinlik'] ?? 2)));
  const [qx, qy] = [g['qx'] ?? 26, g['qy'] ?? 6];
  const kok = agacKur(d, derinlik);
  const dogru = d.x.filter((x, i) => agacSinif(kok, x, d.y[i] ?? 0) === d.s[i]).length;
  return { d, derinlik, qx, qy, kok, ic: icDugumler(kok), yaprak: yaprakSayisi(kok), dogruluk: dogru / d.x.length, sinif: agacSinif(kok, qx, qy) };
}

// Bölme çizgisi: düğümün kutusunun içinde, eşik değerinde dikey ya da yatay.
const bolme = (k: Dugum, kalin: boolean) => {
  const [x0, x1, y0, y1] = k.kutu;
  const e = k.esik ?? 0;
  return k.ozellik === 0
    ? { x0: e, y0, x: e, y: y1, renk: 'murekkep', kesik: kalin ? 0 : 1, kalin: kalin ? 1 : 0 }
    : { x0, y0: e, x: x1, y: e, renk: 'murekkep', kesik: kalin ? 0 : 1, kalin: kalin ? 1 : 0 };
};

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const h = hesapla(girdi);
  const kok = h.kok;
  const digerleri: StatePatch = Object.fromEntries(h.ic.slice(1).map((k, i) => [`parca-b${i + 1}`, bolme(k, false)]));
  const deger = { derinlik: h.derinlik, yaprak: h.yaprak, dogruluk: h.dogruluk };
  const hesap = { esik: kok.esik ?? 0, gini: kok.gini, ekBolme: Math.max(0, h.ic.length - 1), qx: h.qx, qy: h.qy, n: kok.n };
  const kokAdimi = kok.yaprak ? 'saf' : kok.ozellik === 0 ? 'kok-sicaklik' : 'kok-gunes';
  const steps: Step[] = [
    { id: 'gunler', duration: 800, patch: gunYamasi(h.d) },
    { id: kokAdimi, duration: 900, patch: kok.yaprak ? {} : { 'parca-b0': bolme(kok, true) } },
    { id: 'dallar', duration: 900, patch: digerleri },
    { id: 'bolge', duration: 900, patch: { zemin: zeminOf(EKSEN2, (x, y) => agacSinif(kok, x, y)) } },
    { id: h.sinif === 1 ? 'sorgu-bir' : 'sorgu-sifir', duration: 800, patch: { 'nokta-sorgu': { x: h.qx, y: h.qy, renk: h.sinif === 1 ? 'rota' : 'gol', sekil: h.sinif === 1 ? 'daire' : 'kare' } } },
    { id: 'derinlik', duration: 500 },
    { id: 'ozet', duration: 500 },
  ];
  return { timeline: { initial: { deger, hesap }, steps }, ...(h.derinlik >= 4 && h.dogruluk === 1 ? { uyari: 'ezber' } : {}) };
}

export default konuTanimla({
  unite: 'siniflandirma',
  slug: 'karar-agaci',
  sira: 5,
  sahne: { tur: 'veri', veri: EKSEN2 },
  onKosul: ['siniflandirma/knn', 'matematik/dagilimlar'],
  ilgili: ['siniflandirma/topluluk', 'ornekten-ogrenmek/asiri-ogrenme'],
  girdiler: [{ id: 'derinlik', min: 1, max: 4, adim: 1, varsayilan: 2 }, ...sorguGirdileri(), ...gunGirdileri()],
  aletler: [sorguAleti(), ...gunAletleri()],
  uret,
  defter: {
    hesapla: (g) => {
      const h = hesapla(g);
      return [h.yaprak, h.dogruluk, h.sinif, h.kok.ozellik ?? -1, h.kok.esik ?? -1];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'def gini(s):',
        '    if not s:',
        '        return 0',
        '    p = sum(s) / len(s)',
        '    return 1 - p * p - (1 - p) ** 2',
        '',
        'def puan(sol, sag):',
        '    n = len(sol) + len(sag)',
        '    return (len(sol) * gini(sol)',
        '        + len(sag) * gini(sag)) / n',
        '',
        '# her özellik ve eşik için puan',
        '# hesaplanır, en küçüğü seçilir',
      ],
      isaret: { gunler: [1], 'kok-sicaklik': [7, 8, 9, 10], 'kok-gunes': [7, 8, 9, 10], saf: [1, 2, 3, 4, 5], dallar: [12, 13], bolge: [12, 13], 'sorgu-bir': [12], 'sorgu-sifir': [12], derinlik: [12, 13], ozet: [1, 7] },
    },
    kutuphane: {
      kutuphane: 'scikit-learn',
      satirlar: [
        'from sklearn.tree import \\',
        '    DecisionTreeClassifier',
        'from sklearn.tree import export_text',
        '',
        'model = DecisionTreeClassifier(',
        '    max_depth={derinlik:t})',
        'model.fit(X, s)',
        'print(export_text(model))',
        'print(model.predict([[{qx}, {qy}]]))',
      ],
      isaret: { gunler: [7], 'kok-sicaklik': [7, 8], 'kok-gunes': [7, 8], saf: [7], dallar: [8], bolge: [9], 'sorgu-bir': [9], 'sorgu-sifir': [9], derinlik: [5, 6], ozet: [7, 8, 9] },
    },
  },
});
