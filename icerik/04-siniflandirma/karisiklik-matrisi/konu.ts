import type { Step } from '@root101/cekirdek';
import { konuTanimla, type Alet, type Uretim } from '@/lib/konu.ts';
import { EKSEN_P, gunAletleri, gunGirdileri, gunlerOf, gunYamasi, karisiklik, lojistikUydur, olcutler, sigmoid } from '@/lib/siniflandirma.ts';

export function hesapla(g: Readonly<Record<string, number>>) {
  const d = gunlerOf(g);
  const esik = g['esik'] ?? 0.5;
  const { w, b } = lojistikUydur(d.x, d.s);
  const p = d.x.map((v) => sigmoid(w * v + b));
  const k = karisiklik(p, d.s, esik);
  // Eşiğin sıcaklık karşılığı: bu sıcaklıktan sonrası tükenir sayılır.
  const xs = (Math.log(esik / (1 - esik)) - b) / w;
  return { d, esik, w, b, p, k, o: olcutler(k), xs };
}

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const h = hesapla(girdi);
  const { xMin, xMax } = EKSEN_P;
  const xs = Math.min(xMax, Math.max(xMin, h.xs));
  // Dört grubun sayısı grafiğin dört köşesine yazılır: üst satır gerçekten tükenen günler, sağ taraf tükenir denenler.
  const [sol, sag] = [(xMin + xs) / 2, (xs + xMax) / 2];
  const yazi = (etiket: string, x: number, y: number) => ({ x, y, etiket, hiza: 'middle' });
  const deger = { esik: h.esik, dp: h.k.dp, yp: h.k.yp, yn: h.k.yn, dn: h.k.dn };
  const hesap = { dogruluk: h.o.dogruluk, kesinlik: h.o.kesinlik, duyarlilik: h.o.duyarlilik, f1: h.o.f1, xs: h.xs };
  const steps: Step[] = [
    { id: 'model', duration: 900, patch: { ...gunYamasi(h.d, true), 'egri-model': { sigmoid: 1, w: h.w, b: h.b, renk: 'soluk' } } },
    { id: 'esik', duration: 800, patch: { 'parca-esik': { x0: xs, y0: 0, x: xs, y: 1, renk: 'murekkep', kesik: 0, kalin: 1 } } },
    { id: 'dp', duration: 600, patch: { 'yazi-dp': yazi('dp', sag, 0.82) } },
    { id: 'yp', duration: 600, patch: { 'yazi-yp': yazi('yp', sag, 0.18) } },
    { id: 'yn', duration: 600, patch: { 'yazi-yn': yazi('yn', sol, 0.82) } },
    { id: 'dn', duration: 600, patch: { 'yazi-dn': yazi('dn', sol, 0.18) } },
    { id: 'dogruluk', duration: 500 },
    { id: 'kesinlik', duration: 500 },
    { id: 'f1', duration: 500 },
    { id: 'ozet', duration: 500 },
  ];
  const uyari = h.w <= 0 ? 'ters' : h.k.dp + h.k.yp === 0 ? 'tanimsiz' : undefined;
  return { timeline: { initial: { deger, hesap }, steps }, ...(uyari ? { uyari } : {}) };
}

// Eşik çizgisi yatayda çekilir: bırakıldığı sıcaklıktaki olasılık yeni eşik olur.
const esikAleti: Alet = {
  id: 'esik',
  girdiler: ['esik'],
  yon: 'x',
  yer: (g, f) => {
    const h = hesapla(g);
    return f['parca-esik'] && h.xs >= EKSEN_P.xMin && h.xs <= EKSEN_P.xMax ? { x: h.xs, y: 0.5 } : null;
  },
  tasi: (n, g) => {
    const h = hesapla(g);
    return { esik: sigmoid(h.w * n.x + h.b) };
  },
};

export default konuTanimla({
  unite: 'siniflandirma',
  slug: 'karisiklik-matrisi',
  sira: 9,
  sahne: { tur: 'veri', veri: EKSEN_P },
  onKosul: ['siniflandirma/lojistik-regresyon', 'ornekten-ogrenmek/egitim-test'],
  ilgili: ['siniflandirma/roc', 'ornekten-ogrenmek/regresyon-olcutleri', 'matematik/olasilik'],
  girdiler: [{ id: 'esik', min: 0.05, max: 0.95, adim: 0.05, varsayilan: 0.5 }, ...gunGirdileri(false)],
  aletler: [esikAleti, ...gunAletleri(true)],
  uret,
  defter: {
    hesapla: (g) => {
      const h = hesapla(g);
      return [h.k.dp, h.k.yp, h.k.yn, h.k.dn, h.o.dogruluk, h.o.kesinlik, h.o.duyarlilik, h.o.f1];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'def matris(p, s, esik):',
        '    dp = yp = yn = dn = 0',
        '    for q, c in zip(p, s):',
        '        t = q >= esik',
        '        if t and c == 1: dp += 1',
        '        elif t: yp += 1',
        '        elif c == 1: yn += 1',
        '        else: dn += 1',
        '    return dp, yp, yn, dn',
        '',
        'dp, yp, yn, dn = matris(p, s, {esik})',
        'kesinlik = dp / (dp + yp)',
        'duyarlilik = dp / (dp + yn)',
      ],
      isaret: { model: [11], esik: [4], dp: [5], yp: [6], yn: [7], dn: [8], dogruluk: [9, 11], kesinlik: [12, 13], f1: [12, 13], ozet: [11, 12, 13] },
    },
    kutuphane: {
      kutuphane: 'scikit-learn',
      satirlar: [
        'from sklearn.metrics import \\',
        '    confusion_matrix, f1_score',
        '',
        't = [int(q >= {esik}) for q in p]',
        'print(confusion_matrix(s, t))',
        'print(f1_score(s, t))',
      ],
      isaret: { model: [4], esik: [4], dp: [5], yp: [5], yn: [5], dn: [5], dogruluk: [5], kesinlik: [5], f1: [6], ozet: [5, 6] },
    },
  },
});
