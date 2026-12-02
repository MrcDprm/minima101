import type { Step } from '@root101/cekirdek';
import { konuTanimla, type Uretim } from '@/lib/konu.ts';
import { izgaraGirdisi, izgaraOf, KUTU, kutuOf, N, ortala, pikselGirdileri, pikselId, rakamIleri } from '@/lib/rakam.ts';
import { cizimIzgarasi, cubuklar, gizliIzgara, ikinci, kucukIzgara, ORTA_X, YER, yazi } from '@/lib/rakam-sahnesi.ts';

// Kullanıcı ızgaraya kendi rakamını çizer. Çizim önce ortalanır: dolu hücrelerin kutusu bulunur, uzun kenarı 10
// hücre olacak biçimde ölçeklenip ortaya konur. Eğitimdeki çizimler de böyle ortalandığı için ağ, rakamın
// ızgaranın neresine ve ne büyüklükte çizildiğinden etkilenmez.
const BASLANGIC = [
  '............',
  '.####.......',
  '#....#......',
  '.....#......',
  '....#.......',
  '...#........',
  '..#.........',
  '.######.....',
  '............',
  '............',
  '............',
  '............',
];
const hazir = (no: number): number[] => (no === 2 ? new Array<number>(N * N).fill(0) : BASLANGIC.flatMap((s) => [...s].map((c) => (c === '#' ? 1 : 0))));

export function hesapla(g: Readonly<Record<string, number>>) {
  const izgara = izgaraOf(g, hazir(Math.round(g['hazir'] ?? 1)));
  const kutu = kutuOf(izgara);
  const ortalanmis = ortala(izgara);
  return { izgara, kutu, ortalanmis, ...rakamIleri(ortalanmis) };
}

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const h = hesapla(girdi);
  const dolu = h.izgara.reduce((a, b) => a + b, 0);
  const cizim = { ...cizimIzgarasi(h.izgara, 'p'), ...yazi('girdi', YER.girdi.x + (N * YER.girdi.h) / 2, 'cizim') };
  if (!h.kutu) {
    return { timeline: { initial: { deger: { dolu } }, steps: [{ id: 'ciz', duration: 600, patch: cizim }, { id: 'bos', duration: 600 }, { id: 'ozet', duration: 500 }] } };
  }
  const k = h.kutu;
  const [yukseklik, genislik] = [k.r1 - k.r0 + 1, k.c1 - k.c0 + 1];
  const deger = { tahmin: h.tahmin, guven: h.guven * 100, dolu };
  const ik = ikinci(h.p, h.tahmin);
  const hesap = { genislik, yukseklik, olcek: KUTU / Math.max(genislik, yukseklik), ikinci: ik.ikinci, ikinciP: ik.ikinciP * 100 };
  const g = YER.girdi;
  const steps: Step[] = [
    { id: 'ciz', duration: 700, patch: cizim },
    { id: 'kutu', duration: 800, patch: { 'kutu-cizim': { x: g.x + k.c0 * g.h - 3, y: g.y + k.r0 * g.h - 3, w: genislik * g.h + 6, h: yukseklik * g.h + 6 } } },
    { id: 'merkezle', duration: 900, patch: { ...kucukIzgara('ortalanmis', YER.ortaUst, h.ortalanmis, 'ikili'), ...yazi('ortalanmis', ORTA_X, 'ortalanmis') } },
    {
      id: 'gizli',
      duration: 900,
      patch: { 'kutu-cizim': null, ...gizliIzgara(h.gizli, YER.ortaAlt), ...yazi('gizli', ORTA_X, 'gizli', YER.ortaAlt.y - 10) },
    },
    { id: 'olasilik', duration: 900, patch: { ...cubuklar(h.p), ...yazi('olasilik', YER.cubuk.x + 56, 'olasilik') } },
    { id: h.guven >= 0.5 ? 'tahmin' : 'kararsiz', duration: 800, patch: cubuklar(h.p, h.tahmin) },
    { id: 'ozet', duration: 500 },
  ];
  return { timeline: { initial: { deger, hesap }, steps } };
}

export default konuTanimla({
  unite: 'sinir-agi',
  slug: 'kendin-ciz',
  sira: 12,
  sahne: { tur: 'piksel' },
  onKosul: ['sinir-agi/rakam-tanima'],
  ilgili: ['sinir-agi/softmax', 'evrisimli-aglar/veri-artirma'],
  girdiler: [{ id: 'hazir', min: 1, max: 2, adim: 1, varsayilan: 1 }, ...pikselGirdileri(hazir(1))],
  // Çiz kalemi hücreyi doldurur, Sil kalemi boşaltır.
  kalemler: ['ciz', 'sil'],
  boya: (hedef, kalem, _g) => {
    const p = /^p(\d+)$/.exec(hedef);
    return p ? { [pikselId(Number(p[1]))]: kalem === 'sil' ? 0 : 1 } : {};
  },
  uyarla: (eski, yeni) => (yeni['hazir'] !== eski['hazir'] ? { ...yeni, ...izgaraGirdisi(hazir(Math.round(yeni['hazir'] ?? 1))) } : { ...yeni }),
  uret,
  defter: {
    hesapla: (g) => {
      const h = hesapla(g);
      return [...h.ortalanmis, ...h.p, h.tahmin];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'dolu = [(r, c) for r in range(12)',
        '        for c in range(12) if g[r][c]]',
        'r0 = min(r for r, c in dolu)',
        'c0 = min(c for r, c in dolu)',
        'h = max(r for r, c in dolu) - r0 + 1',
        'w = max(c for r, c in dolu) - c0 + 1',
        'm = max(h, w)',
        'nh = max(1, (20 * h + m) // (2 * m))',
        'nw = max(1, (20 * w + m) // (2 * m))',
        '# her hedef hücre kaynak bloğunun',
        '# herhangi bir hücresi doluysa dolar',
        'x = ortala(g)',
        'p = ag(x)',
        'print(p.index(max(p)), max(p))',
      ],
      isaret: { ciz: [1, 2], bos: [1, 2], kutu: [3, 4, 5, 6], merkezle: [7, 8, 9, 10, 11, 12], gizli: [13], olasilik: [13], tahmin: [14], kararsiz: [14], ozet: [12, 13, 14] },
    },
    kutuphane: {
      kutuphane: 'PyTorch',
      satirlar: [
        'import torch',
        '',
        'g = torch.tensor(cizim).float()',
        'dolu = g.nonzero()',
        'r0, c0 = dolu.min(0).values',
        'r1, c1 = dolu.max(0).values',
        'kutu = g[r0:r1 + 1, c0:c1 + 1]',
        'x = ortala(kutu)',
        'p = torch.softmax(ag(x[None]), 1)',
        'print(p.argmax(), p.max())',
      ],
      isaret: { ciz: [3], bos: [4], kutu: [4, 5, 6, 7], merkezle: [8], gizli: [9], olasilik: [9], tahmin: [10], kararsiz: [10], ozet: [7, 8, 9] },
    },
  },
});
