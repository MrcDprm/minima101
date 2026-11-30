import type { StatePatch, Step } from '@root101/cekirdek';
import { konuTanimla, type Uretim } from '@/lib/konu.ts';
import { agacKur, agacSinif, EKSEN2, gunAletleri, gunGirdileri, gunlerOf, gunYamasi, M, orman, sorguAleti, sorguGirdileri, zeminOf } from '@/lib/siniflandirma.ts';

export function hesapla(g: Readonly<Record<string, number>>) {
  const d = gunlerOf(g);
  const agac = Math.min(25, Math.max(1, Math.round(g['agac'] ?? 15)));
  const derinlik = Math.min(4, Math.max(1, Math.round(g['derinlik'] ?? 3)));
  const tohum = Math.round(g['tohum'] ?? 1);
  const [qx, qy] = [g['qx'] ?? 26, g['qy'] ?? 6];
  const tek = agacKur(d, derinlik);
  const o = orman(d, tohum, agac, derinlik);
  const ilk = o.agaclar[0]?.idx ?? [];
  const essiz = new Set(ilk).size;
  const dogruluk = (f: (x: number, y: number) => number) => d.x.filter((x, i) => f(x, d.y[i] ?? 0) === d.s[i]).length / M;
  return {
    d,
    agac,
    derinlik,
    qx,
    qy,
    tek,
    o,
    ilk,
    essiz,
    oy: o.oy(qx, qy),
    sinif: o.sinif(qx, qy),
    tekDog: dogruluk((x, y) => agacSinif(tek, x, y)),
    ormanDog: dogruluk(o.sinif),
  };
}

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const h = hesapla(girdi);
  const secili = new Set(h.ilk);
  const orneklem: StatePatch = Object.fromEntries(Object.entries(gunYamasi(h.d)).map(([id, e], i) => [id, { ...e, opacity: secili.has(i) ? 1 : 0.2 }]));
  const ilkAgac = h.o.agaclar[0]?.kok ?? h.tek;
  const deger = { agac: h.agac, oy: h.oy, sinif: h.sinif };
  const hesap = { essiz: h.essiz, eksik: M - h.essiz, qx: h.qx, qy: h.qy, tekDog: h.tekDog, ormanDog: h.ormanDog, derinlik: h.derinlik };
  const steps: Step[] = [
    { id: 'gunler', duration: 800, patch: gunYamasi(h.d) },
    { id: 'tek', duration: 900, patch: { zemin: zeminOf(EKSEN2, (x, y) => agacSinif(h.tek, x, y)) } },
    { id: 'orneklem', duration: 900, patch: { ...orneklem, zemin: null } },
    { id: 'ilk-agac', duration: 900, patch: { zemin: zeminOf(EKSEN2, (x, y) => agacSinif(ilkAgac, x, y)) } },
    { id: 'orman', duration: 1000, patch: { ...gunYamasi(h.d), zemin: zeminOf(EKSEN2, h.o.sinif) } },
    { id: h.sinif === 1 ? 'sorgu-bir' : 'sorgu-sifir', duration: 800, patch: { 'nokta-sorgu': { x: h.qx, y: h.qy, renk: h.sinif === 1 ? 'rota' : 'gol', sekil: h.sinif === 1 ? 'daire' : 'kare' } } },
    { id: 'artirma', duration: 500 },
    { id: 'ozet', duration: 500 },
  ];
  return { timeline: { initial: { deger, hesap }, steps }, ...(h.agac % 2 === 0 ? { uyari: 'cift' } : {}) };
}

export default konuTanimla({
  unite: 'siniflandirma',
  slug: 'topluluk',
  sira: 6,
  sahne: { tur: 'veri', veri: EKSEN2 },
  onKosul: ['siniflandirma/karar-agaci', 'ornekten-ogrenmek/asiri-ogrenme'],
  ilgili: ['siniflandirma/svm', 'derin-egitim/dropout'],
  girdiler: [
    { id: 'agac', min: 1, max: 25, adim: 1, varsayilan: 15 },
    { id: 'derinlik', min: 1, max: 4, adim: 1, varsayilan: 3 },
    { id: 'tohum', min: 0, max: 20, adim: 1, varsayilan: 1 },
    ...sorguGirdileri(),
    ...gunGirdileri(),
  ],
  aletler: [sorguAleti(), ...gunAletleri()],
  uret,
  defter: {
    hesapla: (g) => {
      const h = hesapla(g);
      return [h.oy, h.sinif, h.essiz, h.tekDog, h.ormanDog];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'def torbala(gunler, sayi, kur):',
        '    agaclar = []',
        '    for _ in range(sayi):',
        '        orneklem = [',
        '            random.choice(gunler)',
        '            for _ in gunler]',
        '        agaclar.append(kur(orneklem))',
        '    return agaclar',
        '',
        'def oyla(agaclar, x):',
        '    oy = sum(a(x) for a in agaclar)',
        '    return int(2 * oy >= len(agaclar))',
      ],
      isaret: { gunler: [1], tek: [7], orneklem: [4, 5, 6], 'ilk-agac': [7], orman: [3, 7, 8], 'sorgu-bir': [10, 11, 12], 'sorgu-sifir': [10, 11, 12], artirma: [10], ozet: [1, 10] },
    },
    kutuphane: {
      kutuphane: 'scikit-learn',
      satirlar: [
        'from sklearn.ensemble import \\',
        '    RandomForestClassifier',
        '',
        'model = RandomForestClassifier(',
        '    n_estimators={agac:t},',
        '    max_depth={derinlik:t},',
        '    random_state={tohum:t})',
        'model.fit(X, s)',
        'print(model.predict([[{qx}, {qy}]]))',
      ],
      isaret: { gunler: [8], tek: [6], orneklem: [5, 7], 'ilk-agac': [6], orman: [4, 5, 8], 'sorgu-bir': [9], 'sorgu-sifir': [9], artirma: [1], ozet: [4, 8, 9] },
    },
  },
});
