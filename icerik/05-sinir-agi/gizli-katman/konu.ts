import type { StatePatch, Step } from '@root101/cekirdek';
import { agirlikAleti, dugumAleti } from '@/lib/alet-turleri.ts';
import { konuTanimla, type Girdi, type Uretim } from '@/lib/konu.ts';
import { adim, KAPI_GIRDI, KAPILAR } from '@/lib/sinir.ts';

// 2-2-1 ağ, basamak aktivasyonlu. Varsayılan ağırlıklarla h₁ VEYA, h₂ VE hesaplar; çıktı h₁ − h₂ − 0,5 ile özel veyadır.
export const YER = {
  a: { x: 80, y: 100 },
  b: { x: 80, y: 236 },
  h1: { x: 280, y: 84 },
  h2: { x: 280, y: 252 },
  y: { x: 470, y: 168 },
} as const;

// Çapraz giden iki çizginin ağırlık kutuları ortada üst üste binmesin diye girdi tarafına yakın durur.
const ORAN: Readonly<Record<string, number>> = { w21: 0.3, w12: 0.3 };

const P = (id: string, varsayilan: number): Girdi => ({ id, min: -2, max: 2, adim: 0.5, varsayilan });
export const PARAMETRE: readonly Girdi[] = [P('w11', 1), P('w21', 1), P('b1', -0.5), P('w12', 1), P('w22', 1), P('b2', -1.5), P('v1', 1), P('v2', -1), P('c', -0.5)];

export function ag(g: Readonly<Record<string, number>>, a: number, b: number) {
  const p = (id: string) => g[id] ?? PARAMETRE.find((x) => x.id === id)?.varsayilan ?? 0;
  const h1 = adim(p('w11') * a + p('w21') * b + p('b1'));
  const h2 = adim(p('w12') * a + p('w22') * b + p('b2'));
  return { h1, h2, y: adim(p('v1') * h1 + p('v2') * h2 + p('c')) };
}

export function hesapla(g: Readonly<Record<string, number>>) {
  const [a, b] = [Math.round(g['a'] ?? 0), Math.round(g['b'] ?? 1)];
  const tablo = KAPI_GIRDI.map(([x, z]) => ag(g, x, z).y);
  const dogru = tablo.filter((v, i) => v === KAPILAR.xor[i]).length;
  return { a, b, ...ag(g, a, b), tablo, dogru };
}

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const h = hesapla(girdi);
  const p = (id: string) => girdi[id] ?? PARAMETRE.find((x) => x.id === id)?.varsayilan ?? 0;
  const dugum = (ad: keyof typeof YER, deger: number, etiket: string, yer: string, ek: Record<string, number | string> = {}): StatePatch => ({
    [`dugum-${ad}`]: { ...YER[ad], deger, ad: etiket, yer, ...ek },
  });
  const kenar = (id: string, a: string, b: string, etkin = 1): StatePatch => ({ [`kenar-${id}`]: { a, b, w: p(id), etkin, ...(ORAN[id] ? { oran: ORAN[id] } : {}) } });
  const renk = (v: number) => (v === 1 ? 'rota' : 'gol');
  const deger = { a: h.a, b: h.b, h1: h.h1, h2: h.h2, y: h.y };
  // Uzay adımı her girdinin gittiği (h₁, h₂) çiftini yazar: p gizli h₁, q gizli h₂.
  const uzay = Object.fromEntries(KAPI_GIRDI.flatMap(([x, z]) => {
    const r = ag(girdi, x, z);
    return [[`p${x}${z}`, r.h1], [`q${x}${z}`, r.h2]];
  }));
  const hesap = { b1: p('b1'), b2: p('b2'), c: p('c'), t00: h.tablo[0] ?? 0, t01: h.tablo[1] ?? 0, t10: h.tablo[2] ?? 0, t11: h.tablo[3] ?? 0, dogru: h.dogru, ...uzay };
  const steps: Step[] = [
    { id: 'girdi', duration: 700, patch: { ...dugum('a', h.a, 'a', 'sol'), ...dugum('b', h.b, 'b', 'sol') } },
    { id: 'gizli1', duration: 900, patch: { ...dugum('h1', h.h1, 'h1', 'ust', { vurgu: 1, renk: renk(h.h1) }), ...kenar('w11', 'a', 'h1'), ...kenar('w21', 'b', 'h1') } },
    {
      id: 'gizli2',
      duration: 900,
      patch: { 'dugum-h1': { vurgu: 0 }, ...dugum('h2', h.h2, 'h2', 'alt', { vurgu: 1, renk: renk(h.h2) }), ...kenar('w12', 'a', 'h2'), ...kenar('w22', 'b', 'h2') },
    },
    {
      id: 'cikti',
      duration: 900,
      patch: { 'dugum-h2': { vurgu: 0 }, ...dugum('y', h.y, 'y', 'ust', { vurgu: 1, renk: renk(h.y) }), ...kenar('v1', 'h1', 'y'), ...kenar('v2', 'h2', 'y') },
    },
    { id: 'tablo', duration: 500, patch: { 'dugum-y': { vurgu: 0 } } },
    { id: 'uzay', duration: 500 },
    { id: 'ozet', duration: 500 },
  ];
  return { timeline: { initial: { deger, hesap }, steps }, ...(h.dogru < 4 ? { uyari: 'xor-degil' } : {}) };
}

export default konuTanimla({
  unite: 'sinir-agi',
  slug: 'gizli-katman',
  sira: 5,
  sahne: { tur: 'ag' },
  onKosul: ['sinir-agi/xor'],
  ilgili: ['sinir-agi/ileri-yayilim', 'siniflandirma/kernel'],
  girdiler: [{ id: 'a', min: 0, max: 1, adim: 1, varsayilan: 0 }, { id: 'b', min: 0, max: 1, adim: 1, varsayilan: 1 }, ...PARAMETRE],
  aletler: [
    dugumAleti('a', 'a', YER.a),
    dugumAleti('b', 'b', YER.b),
    agirlikAleti('w11', 'w11', YER.a, YER.h1),
    agirlikAleti('w21', 'w21', YER.b, YER.h1, ORAN['w21']),
    agirlikAleti('w12', 'w12', YER.a, YER.h2, ORAN['w12']),
    agirlikAleti('w22', 'w22', YER.b, YER.h2),
    agirlikAleti('v1', 'v1', YER.h1, YER.y),
    agirlikAleti('v2', 'v2', YER.h2, YER.y),
  ],
  uret,
  defter: {
    hesapla: (g) => {
      const h = hesapla(g);
      return [h.h1, h.h2, h.y, ...h.tablo, h.dogru];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'def adim(z):',
        '    return 1 if z >= 0 else 0',
        '',
        'w11, w21, b1 = {w11}, {w21}, {b1}',
        'w12, w22, b2 = {w12}, {w22}, {b2}',
        'v1, v2, c = {v1}, {v2}, {c}',
        '',
        'def ag(a, b):',
        '    h1 = adim(w11 * a + w21 * b + b1)',
        '    h2 = adim(w12 * a + w22 * b + b2)',
        '    return adim(v1 * h1 + v2 * h2 + c)',
        '',
        'for a, b in [(0, 0), (0, 1),',
        '             (1, 0), (1, 1)]:',
        '    print(a, b, ag(a, b))',
      ],
      isaret: { girdi: [13, 14], gizli1: [4, 9], gizli2: [5, 10], cikti: [6, 11], tablo: [13, 14, 15], uzay: [9, 10], ozet: [8, 9, 10, 11] },
    },
    kutuphane: {
      kutuphane: 'PyTorch',
      satirlar: [
        'import torch',
        '',
        'gizli = torch.nn.Linear(2, 2)',
        'cikti = torch.nn.Linear(2, 1)',
        'x = torch.tensor([[0., 0.], [0., 1.],',
        '                  [1., 0.], [1., 1.]])',
        'h = (gizli(x) >= 0).float()',
        'y = (cikti(h) >= 0).float()',
        'print(y)',
      ],
      isaret: { girdi: [5, 6], gizli1: [3, 7], gizli2: [3, 7], cikti: [4, 8], tablo: [9], uzay: [7], ozet: [3, 4, 7, 8] },
    },
  },
});
