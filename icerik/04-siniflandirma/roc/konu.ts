import type { StatePatch, Step } from '@root101/cekirdek';
import { esitMi, konuTanimla, uydur, type Alet, type Girdi, type Uretim, type VeriTanimi } from '@/lib/konu.ts';
import { GUNLER, karisiklik, lojistikUydur, oran, roc, sigmoid } from '@/lib/siniflandirma.ts';

// Yatay eksen yanlış pozitif oranı, dikey eksen doğru pozitif oranı.
export const EKSEN_ROC: VeriTanimi = { xMin: 0, xMax: 1, yMin: 0, yMax: 1, xAdim: 0.25, yAdim: 0.25 };
const ESIK: Girdi = { id: 'esik', min: 0.05, max: 0.95, adim: 0.05, varsayilan: 0.5 };

// Model, karışıklık matrisi konusundaki gibi 16 günden öğrenilen lojistik regresyondur.
const MODEL = lojistikUydur([...GUNLER.x], [...GUNLER.s]);
const P = GUNLER.x.map((v) => sigmoid(MODEL.w * v + MODEL.b));
const S = [...GUNLER.s];
export const ROC = roc(P, S);

export function noktaOf(esik: number) {
  const k = karisiklik(P, S, esik);
  return { ypo: oran(k.yp, k.yp + k.dn), dpo: oran(k.dp, k.dp + k.yn) };
}

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const esik = girdi['esik'] ?? 0.5;
  const n = noktaOf(esik);
  const egri: StatePatch = Object.fromEntries(
    ROC.noktalar.slice(1).map((b, i) => {
      const a = ROC.noktalar[i]!;
      return [`parca-r${i}`, { x0: a.ypo, y0: a.dpo, x: b.ypo, y: b.dpo, renk: 'rota', kesik: 0, kalin: 1 }];
    }),
  );
  const deger = { esik, dpo: n.dpo, ypo: n.ypo, auc: ROC.alan };
  const steps: Step[] = [
    { id: 'eksen', duration: 700, patch: { 'parca-rastgele': { x0: 0, y0: 0, x: 1, y: 1, renk: 'soluk' }, 'yazi-rastgele': { x: 0.72, y: 0.6, etiket: 'rastgele', hiza: 'start' } } },
    { id: 'nokta', duration: 800, patch: { 'nokta-esik': { x: n.ypo, y: n.dpo, renk: 'pirinc', etiket: 'esik', yer: 'alt' } } },
    { id: 'egri', duration: 1200, patch: egri },
    { id: 'kose', duration: 700, patch: { 'nokta-kusursuz': { x: 0, y: 1, renk: 'gol', bos: 1, etiket: 'kusursuz', yer: 'alt' } } },
    { id: 'auc', duration: 500 },
    { id: 'secim', duration: 500 },
    { id: 'ozet', duration: 500 },
  ];
  return { timeline: { initial: { deger }, steps } };
}

// Eşiğin noktası eğri üzerinde tutulur. Bırakılan yere en yakın noktayı veren eşik seçilir; eşitlikte şimdiki
// eşiğe en yakın olan, böylece tutup bırakmak eşiği değiştirmez.
const ADAYLAR = Array.from({ length: Math.round((ESIK.max - ESIK.min) / ESIK.adim) + 1 }, (_, k) => uydur(ESIK, ESIK.min + k * ESIK.adim));
const esikAleti: Alet = {
  id: 'esik',
  girdiler: ['esik'],
  yon: 'xy',
  yer: (g, f) => {
    const e = f['nokta-esik'];
    const n = noktaOf(g['esik'] ?? 0.5);
    if (typeof e?.['x'] !== 'number' || typeof e['y'] !== 'number' || !esitMi(e['x'], n.ypo) || !esitMi(e['y'], n.dpo)) return null;
    return { x: n.ypo, y: n.dpo };
  },
  tasi: (p, g) => {
    const simdi = g['esik'] ?? 0.5;
    const uzak = (e: number) => {
      const n = noktaOf(e);
      return (n.ypo - p.x) ** 2 + (n.dpo - p.y) ** 2;
    };
    const en = ADAYLAR.reduce((m, e) => {
      const [a, b] = [uzak(e), uzak(m)];
      return a < b - 1e-12 || (Math.abs(a - b) <= 1e-12 && Math.abs(e - simdi) < Math.abs(m - simdi)) ? e : m;
    });
    return { esik: en };
  },
};

export default konuTanimla({
  unite: 'siniflandirma',
  slug: 'roc',
  sira: 10,
  sahne: { tur: 'veri', veri: EKSEN_ROC },
  onKosul: ['siniflandirma/karisiklik-matrisi'],
  ilgili: ['siniflandirma/lojistik-regresyon', 'ornekten-ogrenmek/regresyon-olcutleri'],
  girdiler: [ESIK],
  aletler: [esikAleti],
  uret,
  defter: {
    hesapla: (g) => {
      const n = noktaOf(g['esik'] ?? 0.5);
      return [n.ypo, n.dpo, ROC.alan, ROC.noktalar.length];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'def roc(p, s):',
        '    esikler = [float("inf")]',
        '    esikler += sorted(set(p),',
        '                      reverse=True)',
        '    noktalar = []',
        '    for e in esikler:',
        '        dp, yp, yn, dn = \\',
        '            matris(p, s, e)',
        '        ypo = yp / (yp + dn)',
        '        dpo = dp / (dp + yn)',
        '        noktalar.append((ypo, dpo))',
        '    return noktalar',
      ],
      isaret: { eksen: [1], nokta: [7, 8, 9, 10], egri: [2, 3, 4, 6, 11], kose: [9, 10], auc: [12], secim: [6], ozet: [1, 12] },
    },
    kutuphane: {
      kutuphane: 'scikit-learn',
      satirlar: [
        'from sklearn.metrics import \\',
        '    roc_curve, roc_auc_score',
        '',
        'ypo, dpo, esik = roc_curve(s, p)',
        'print(roc_auc_score(s, p))',
      ],
      isaret: { eksen: [4], nokta: [4], egri: [4], kose: [4], auc: [5], secim: [4], ozet: [4, 5] },
    },
  },
});
