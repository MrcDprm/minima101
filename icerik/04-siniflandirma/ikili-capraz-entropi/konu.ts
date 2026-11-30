import type { StatePatch, Step } from '@root101/cekirdek';
import { konuTanimla, type Uretim } from '@/lib/konu.ts';
import { bce, capraz, EKSEN_P, gunAletleri, gunGirdileri, gunlerOf, gunYamasi, lojistikUydur, sigmoid, sigmoidAletleri } from '@/lib/siniflandirma.ts';

// Kayıp göstergesinin dolu olduğu değer.
export const BCE_UST = 1.5;

export function hesapla(g: Readonly<Record<string, number>>) {
  const d = gunlerOf(g);
  const [w, b] = [g['w'] ?? 0.3, g['b'] ?? -6.6];
  const p = d.x.map((v) => sigmoid(w * v + b));
  const kayiplar = p.map((q, i) => capraz(q, d.s[i] ?? 0));
  // En çok kaybettiren gün; eşitlikte ilki.
  const en = kayiplar.reduce((m, k, i) => (k > (kayiplar[m] ?? 0) ? i : m), 0);
  const ogr = lojistikUydur(d.x, d.s);
  return { d, w, b, p, kayiplar, en, kayip: bce(d.x, d.s, w, b), ogr, ogrKayip: bce(d.x, d.s, ogr.w, ogr.b) };
}

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const h = hesapla(girdi);
  const cizgi = (i: number): StatePatch => {
    const [x, s] = [h.d.x[i] ?? 0, h.d.s[i] ?? 0];
    return { [`parca-k${i}`]: { x0: x, y0: s, x, y: h.p[i] ?? 0, renk: s === 1 ? 'rota' : 'gol' } };
  };
  const hepsi = Object.assign({}, ...h.d.x.map((_, i) => cizgi(i))) as StatePatch;
  const en = h.en;
  const deger = { w: h.w, b: h.b, kayip: h.kayip };
  const hesap = {
    gun: en + 1,
    sinif: h.d.s[en] ?? 0,
    gp: h.p[en] ?? 0,
    gk: h.kayiplar[en] ?? 0,
    ogrW: h.ogr.w,
    ogrB: h.ogr.b,
    ogrKayip: h.ogrKayip,
  };
  const steps: Step[] = [
    { id: 'model', duration: 900, patch: { ...gunYamasi(h.d, true), 'egri-model': { sigmoid: 1, w: h.w, b: h.b, renk: 'murekkep' } } },
    { id: h.d.s[en] === 1 ? 'tek-bir' : 'tek-sifir', duration: 800, patch: cizgi(en) },
    { id: 'hepsi', duration: 900, patch: hepsi },
    { id: 'log', duration: 500 },
    { id: 'ortalama', duration: 800, patch: { metre: { deger: h.kayip, ust: BCE_UST, etiket: 'metre' } } },
    { id: 'neden', duration: 500 },
    { id: 'eniyi', duration: 1000, patch: { 'egri-ogr': { sigmoid: 1, w: h.ogr.w, b: h.ogr.b, renk: 'gol' } } },
    { id: 'ozet', duration: 500 },
  ];
  const uyari = h.kayip <= h.ogrKayip * 1.02 + 1e-9 ? 'yakin' : undefined;
  return { timeline: { initial: { deger, hesap }, steps }, ...(uyari ? { uyari } : {}) };
}

export default konuTanimla({
  unite: 'siniflandirma',
  slug: 'ikili-capraz-entropi',
  sira: 2,
  sahne: { tur: 'veri', veri: EKSEN_P },
  onKosul: ['siniflandirma/lojistik-regresyon', 'ornekten-ogrenmek/kayip-fonksiyonu'],
  ilgili: ['sinir-agi/softmax', 'matematik/dagilimlar'],
  girdiler: [
    { id: 'w', min: 0.05, max: 3, adim: 0.05, varsayilan: 0.3 },
    { id: 'b', min: -60, max: 10, adim: 0.1, varsayilan: -6.6 },
    ...gunGirdileri(false),
  ],
  aletler: [...sigmoidAletleri('egri-model'), ...gunAletleri(true)],
  uret,
  defter: {
    hesapla: (g) => {
      const h = hesapla(g);
      return [h.kayip, h.ogrKayip, h.en];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'import math',
        '',
        'def capraz(p, y):',
        '    p = min(max(p, 1e-12), 1 - 1e-12)',
        '    if y == 1:',
        '        return -math.log(p)',
        '    return -math.log(1 - p)',
        '',
        'w, b = {w}, {b}',
        'p = [1 / (1 + math.exp(-(w * a + b)))',
        '     for a in x]',
        'k = [capraz(q, c)',
        '     for q, c in zip(p, s)]',
        'print(sum(k) / len(k))',
      ],
      isaret: { model: [9, 10, 11], 'tek-bir': [5, 6], 'tek-sifir': [7], hepsi: [12, 13], log: [6, 7], ortalama: [14], neden: [3, 4], eniyi: [14], ozet: [12, 13, 14] },
    },
    kutuphane: {
      kutuphane: 'scikit-learn',
      satirlar: [
        'from sklearn.metrics import log_loss',
        '',
        'print(log_loss(s, p))',
      ],
      isaret: { model: [1], 'tek-bir': [3], 'tek-sifir': [3], hepsi: [3], log: [3], ortalama: [3], neden: [3], eniyi: [3], ozet: [3] },
    },
  },
});
