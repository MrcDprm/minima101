import type { StatePatch, Step } from '@root101/cekirdek';
import type { Girdi, Uretim, VeriTanimi } from './konu.ts';
import { zeminOf } from './siniflandirma.ts';
import { adim, KAPI_GIRDI, KAPILAR, perceptron, sinirDogrusu, type Agirlik, type Kapi } from './sinir.ts';

// Perceptron ve tek doğrunun sınırı konularının ortak üreticisi. Dört nokta mantık kapısının girdileridir; kırmızı
// daireler 1, mavi kareler 0 beklenen çıktıdır. Bir noktaya dokununca beklenen çıktısı değişir, böylece her
// kapı kurulabilir. Hazır kapı seçilince dört çıktı o kapıdan dolar.
export const EKSEN_KAPI: VeriTanimi = { xMin: -0.5, xMax: 1.5, yMin: -0.5, yMax: 1.5, xAdim: 0.5, yAdim: 0.5 };
export const HAZIR: readonly Kapi[] = ['ve', 'veya', 'xor'];
const GRUP = 5;
const yId = (i: number) => `y${i}`;

export const kapiGirdileri = (varsayilanKapi: number): Girdi[] => [
  { id: 'kapi', min: 1, max: HAZIR.length, adim: 1, varsayilan: varsayilanKapi },
  ...KAPILAR[HAZIR[varsayilanKapi - 1] ?? 've'].map((v, i) => ({ id: yId(i), min: 0, max: 1, adim: 1, varsayilan: v, gizli: true })),
  { id: 'lr', min: 0.05, max: 1, adim: 0.05, varsayilan: 0.2 },
  { id: 'w1', min: -1, max: 1, adim: 0.1, varsayilan: 0.5 },
  { id: 'w2', min: -1, max: 1, adim: 0.1, varsayilan: -0.4 },
  { id: 'b', min: -1, max: 1, adim: 0.1, varsayilan: 0.1 },
];

export function beklenenOf(g: Readonly<Record<string, number>>, varsayilanKapi: number): number[] {
  const hazir = KAPILAR[HAZIR[Math.round(g['kapi'] ?? varsayilanKapi) - 1] ?? 've'];
  return hazir.map((v, i) => Math.round(g[yId(i)] ?? v));
}

export function kapiUyarla(eski: Readonly<Record<string, number>>, yeni: Readonly<Record<string, number>>): Record<string, number> {
  if (yeni['kapi'] === eski['kapi']) return { ...yeni };
  const hazir = KAPILAR[HAZIR[Math.round(yeni['kapi'] ?? 1) - 1] ?? 've'];
  return { ...yeni, ...Object.fromEntries(hazir.map((v, i) => [yId(i), v])) };
}

// Noktaya dokunmak beklenen çıktısını 0 ile 1 arasında değiştirir.
export function kapiBoya(hedef: string, _kalem: string, g: Readonly<Record<string, number>>): Record<string, number> {
  const m = /^nokta-p(\d)$/.exec(hedef);
  if (!m) return {};
  const i = Number(m[1]);
  if (i > 3) return {};
  return { [yId(i)]: 1 - Math.round(g[yId(i)] ?? 0) };
}

export function hesapla(g: Readonly<Record<string, number>>, varsayilanKapi: number, enCokEpok = 10) {
  const y = beklenenOf(g, varsayilanKapi);
  const bas: Agirlik = { w1: g['w1'] ?? 0.5, w2: g['w2'] ?? -0.4, b: g['b'] ?? 0.1 };
  const lr = g['lr'] ?? 0.2;
  return { y, bas, lr, ...perceptron(y, bas, lr, enCokEpok) };
}

export const noktalar = (y: readonly number[]): StatePatch =>
  Object.fromEntries(KAPI_GIRDI.map(([a, c], i) => [`nokta-p${i}`, { x: a, y: c, renk: y[i] === 1 ? 'rota' : 'gol', sekil: y[i] === 1 ? 'daire' : 'kare' }]));

// Ağırlıkların doğrusu ve karar bölgeleri.
function dogru(w: Agirlik): StatePatch {
  const d = sinirDogrusu(w);
  const zemin = { zemin: zeminOf(EKSEN_KAPI, (x, yy) => adim(w.w1 * x + w.w2 * yy + w.b)) };
  if (!d) return { ...zemin, 'cizgi-sinir': null, 'parca-sinir': null };
  if ('x' in d) return { ...zemin, 'cizgi-sinir': null, 'parca-sinir': { x0: d.x, y0: EKSEN_KAPI.yMin, x: d.x, y: EKSEN_KAPI.yMax, renk: 'murekkep', kesik: 0, kalin: 1 } };
  return { ...zemin, 'parca-sinir': null, 'cizgi-sinir': { w: d.w, b: d.b, renk: 'murekkep' } };
}

const deger = (w: Agirlik, epok: number, sayi: number) => ({ w1: w.w1, w2: w.w2, b: w.b, epok, guncelleme: sayi });

export function perceptronUret(varsayilanKapi: number, ek: (h: ReturnType<typeof hesapla>) => Step[] = () => []) {
  return (girdi: Readonly<Record<string, number>>): Uretim => {
    const h = hesapla(girdi, varsayilanKapi);
    const steps: Step[] = [
      { id: 'kapi', duration: 700, patch: noktalar(h.y) },
      { id: 'baslangic', duration: 900, patch: dogru(h.bas) },
    ];
    const toplam = h.guncellemeler.length;
    const grup = Math.min(GRUP, toplam);
    let onceki = 0;
    for (let k = 1; k <= grup; k++) {
      const son = Math.ceil((k * toplam) / grup);
      const u = h.guncellemeler[son - 1]!;
      const [a, c] = KAPI_GIRDI[u.nokta] ?? [0, 0];
      steps.push({
        id: `guncelle@${k}`,
        duration: 900,
        patch: {
          ...dogru(u),
          [`elips-g${k}`]: { x: a, y: c, rx: 0.11, ry: 0.11, renk: 'pirinc' },
          ...(k > 1 ? { [`elips-g${k - 1}`]: null } : {}),
          deger: deger(u, u.epok, son),
          hesap: { pa: a, pb: c, beklenen: u.beklenen, cikti: u.cikti, grupSayi: son - onceki },
        },
      });
      onceki = son;
    }
    steps.push({ id: h.ogrendi ? 'ogrendi' : 'ogrenemedi', duration: 600, patch: { ...(grup > 0 ? { [`elips-g${grup}`]: null } : {}), deger: deger(h.son, h.epok, toplam) } });
    steps.push(...ek(h), { id: 'ozet', duration: 500 });
    return { timeline: { initial: { deger: deger(h.bas, 0, 0), hesap: { pa: 0, pb: 0, beklenen: 0, cikti: 0, grupSayi: 0 } }, steps } };
  };
}
