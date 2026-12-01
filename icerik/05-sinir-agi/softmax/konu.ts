import type { StatePatch, Step } from '@root101/cekirdek';
import { DUGUM_R } from '@/components/sahneler/AgSahnesi.tsx';
import { dugumAleti } from '@/lib/alet-turleri.ts';
import { konuTanimla, type Alet, type Uretim } from '@/lib/konu.ts';

// Üç sınıflı softmax: logitler sıcaklığa bölünüp üstel alınır, toplama bölünerek olasılık olur. Kayıp, doğru
// sınıfın olasılığının eksi logaritmasıdır; logitlere göre gradyanı (p − y) / T, yani olasılık eksi tek sıcak hedef,
// sıcaklığa bölünmüş.
const SATIR = [70, 168, 266] as const;
export const YER = {
  z: SATIR.map((y) => ({ x: 80, y })),
  e: SATIR.map((y) => ({ x: 225, y })),
  p: SATIR.map((y) => ({ x: 370, y })),
  L: { x: 500, y: 168 },
} as const;

export function hesapla(g: Readonly<Record<string, number>>) {
  const z = [g['z1'] ?? 2, g['z2'] ?? 1, g['z3'] ?? -1];
  const T = g['T'] ?? 1;
  const k = Math.min(3, Math.max(1, Math.round(g['sinif'] ?? 1))) - 1;
  // Girdi sınırlarında z / T en çok 20'dir; üstel taşmaz, en büyük logiti çıkarmaya gerek kalmaz.
  const e = z.map((v) => Math.exp(v / T));
  const S = e.reduce((a, b) => a + b, 0);
  const p = e.map((v) => v / S);
  const L = -Math.log(p[k] ?? 1);
  const gradyan = p.map((v, i) => (v - (i === k ? 1 : 0)) / T);
  const tahmin = p.indexOf(Math.max(...p));
  return { z, T, k, e, S, p, L, gradyan, tahmin };
}

// Bir olasılık düğümüne dokununca doğru sınıf seçimi açılır.
const sinifAleti = (i: number): Alet => ({
  id: `dugum-p${i + 1}`,
  girdiler: ['sinif'],
  yon: 'yok',
  yer: (_g, f) => (typeof f[`dugum-p${i + 1}`]?.['deger'] === 'number' ? { ...YER.p[i]!, genislik: DUGUM_R * 2 + 6, yukseklik: DUGUM_R * 2 + 6 } : null),
  tasi: () => ({}),
});

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const h = hesapla(girdi);
  const dugum = (id: string, yer: { x: number; y: number }, deger: number, ad: string, adYeri: string, ek: Record<string, number | string> = {}): StatePatch => ({
    [`dugum-${id}`]: { ...yer, deger, ad, yer: adYeri, ...ek },
  });
  const ucu = (f: (i: number) => StatePatch): StatePatch => Object.assign({}, f(0), f(1), f(2));
  const deger = { z1: h.z[0], z2: h.z[1], z3: h.z[2], p1: h.p[0], p2: h.p[1], p3: h.p[2], L: h.L };
  const hesap = {
    T: h.T,
    S: h.S,
    sinif: h.k + 1,
    tahmin: h.tahmin + 1,
    pk: h.p[h.k] ?? 0,
    e1: h.e[0],
    e2: h.e[1],
    e3: h.e[2],
    g1: h.gradyan[0],
    g2: h.gradyan[1],
    g3: h.gradyan[2],
  };
  const steps: Step[] = [
    { id: 'logit', duration: 800, patch: ucu((i) => dugum(`z${i + 1}`, YER.z[i]!, h.z[i] ?? 0, `z${i + 1}`, 'ust')) },
    {
      id: 'us',
      duration: 900,
      patch: ucu((i) => ({
        ...dugum(`e${i + 1}`, YER.e[i]!, h.e[i] ?? 0, `e${i + 1}`, 'ust'),
        [`kenar-ze${i + 1}`]: { a: `z${i + 1}`, b: `e${i + 1}`, w: 1, renk: 'murekkep', yazi: 'exp', etkin: 1 },
      })),
    },
    { id: 'toplam', duration: 800, patch: { 'yazi-s': { x: 297, y: 326, etiket: 'toplam' } } },
    {
      id: 'olasilik',
      duration: 900,
      patch: ucu((i) => ({
        ...dugum(`p${i + 1}`, YER.p[i]!, h.p[i] ?? 0, `p${i + 1}`, 'ust', i === h.tahmin ? { renk: 'rota' } : {}),
        [`kenar-ep${i + 1}`]: { a: `e${i + 1}`, b: `p${i + 1}`, w: 1, renk: 'murekkep', yazi: 'bol', etkin: 1 },
      })),
    },
    {
      id: h.tahmin === h.k ? 'dogru' : 'yanlis',
      duration: 800,
      patch: { [`dugum-p${h.k + 1}`]: { vurgu: 1 } },
    },
    {
      id: 'kayip',
      duration: 900,
      patch: {
        'dugum-L': { ...YER.L, deger: h.L, ad: 'L', yer: 'ust', renk: 'pirinc' },
        [`kenar-pL`]: { a: `p${h.k + 1}`, b: 'L', w: 1, renk: 'pirinc', yazi: 'log', etkin: 1 },
      },
    },
    {
      id: 'gradyan',
      duration: 900,
      patch: { [`dugum-p${h.k + 1}`]: { vurgu: 0 }, ...ucu((i) => ({ [`dugum-z${i + 1}`]: { ad: `g${i + 1}`, renk: 'pirinc' } })) },
    },
    { id: 'sicaklik', duration: 600 },
    { id: 'ozet', duration: 500 },
  ];
  return { timeline: { initial: { deger, hesap }, steps } };
}

export default konuTanimla({
  unite: 'sinir-agi',
  slug: 'softmax',
  sira: 9,
  sahne: { tur: 'ag' },
  onKosul: ['siniflandirma/ikili-capraz-entropi', 'sinir-agi/geri-yayilim'],
  ilgili: ['sinir-agi/egitim-dongusu', 'sinir-agi/rakam-tanima'],
  girdiler: [
    { id: 'z1', min: -4, max: 4, adim: 0.5, varsayilan: 2 },
    { id: 'z2', min: -4, max: 4, adim: 0.5, varsayilan: 1 },
    { id: 'z3', min: -4, max: 4, adim: 0.5, varsayilan: -1 },
    { id: 'sinif', min: 1, max: 3, adim: 1, varsayilan: 1 },
    { id: 'T', min: 0.2, max: 5, adim: 0.1, varsayilan: 1 },
  ],
  aletler: [dugumAleti('z1', 'z1', YER.z[0]), dugumAleti('z2', 'z2', YER.z[1]), dugumAleti('z3', 'z3', YER.z[2]), sinifAleti(0), sinifAleti(1), sinifAleti(2)],
  uret,
  defter: {
    hesapla: (g) => {
      const h = hesapla(g);
      return [...h.p, h.L, ...h.gradyan];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'import math',
        '',
        'z = [{z1}, {z2}, {z3}]',
        'T, k = {T}, {sinif:t} - 1',
        'e = [math.exp(v / T) for v in z]',
        'S = sum(e)',
        'p = [v / S for v in e]',
        'L = -math.log(p[k])',
        'g = [(p[i] - (i == k)) / T',
        '     for i in range(3)]',
        'print(p, L, g)',
      ],
      isaret: {
        logit: [3],
        us: [5],
        toplam: [6],
        olasilik: [7],
        dogru: [7, 11],
        yanlis: [7, 11],
        kayip: [4, 8],
        gradyan: [9, 10],
        sicaklik: [4, 5],
        ozet: [5, 6, 7, 8],
      },
    },
    kutuphane: {
      kutuphane: 'PyTorch',
      satirlar: [
        'import torch',
        'import torch.nn.functional as F',
        '',
        'z = torch.tensor([{z1}, {z2}, {z3}],',
        '                 requires_grad=True)',
        'p = F.softmax(z / {T}, dim=0)',
        'L = F.cross_entropy(',
        '    (z / {T}).unsqueeze(0),',
        '    torch.tensor([{sinif:t} - 1]))',
        'L.backward()',
        'print(p, L, z.grad)',
      ],
      isaret: {
        logit: [4, 5],
        us: [6],
        toplam: [6],
        olasilik: [6],
        dogru: [6, 11],
        yanlis: [6, 11],
        kayip: [7, 8, 9],
        gradyan: [10, 11],
        sicaklik: [6, 8],
        ozet: [6, 7, 10],
      },
    },
  },
});
