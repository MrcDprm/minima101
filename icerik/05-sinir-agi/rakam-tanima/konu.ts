import type { Step } from '@root101/cekirdek';
import { konuTanimla, type Uretim } from '@/lib/konu.ts';
import { GIZLI, izgaraGirdisi, izgaraOf, N, noronAgirligi, ornekIzgara, pikselGirdileri, pikselId, rakamIleri } from '@/lib/rakam.ts';
import { cizimIzgarasi, cubuklar, gizliIzgara, ikinci, kucukIzgara, ORTA_X, YER, yazi } from '@/lib/rakam-sahnesi.ts';

// Hazır bir rakam çizimi ağdan geçer: 144 piksel, 32 gizli nöron, 10 olasılık. Bir gizli nöron seçilince onun 144
// ağırlığı ızgara biçiminde görünür: nöronun hangi hücrelerde mürekkep aradığını gösterir.
const VARSAYILAN = 3;
const ornek = ornekIzgara(VARSAYILAN);
// Varsayılan nöron, varsayılan çizimde en çok ateşlenen nöron.
const ilkGizli = rakamIleri(ornek).gizli;
const VARSAYILAN_NORON = ilkGizli.indexOf(Math.max(...ilkGizli)) + 1;

export function hesapla(g: Readonly<Record<string, number>>) {
  const rakam = Math.min(9, Math.max(0, Math.round(g['rakam'] ?? VARSAYILAN)));
  const izgara = izgaraOf(g, ornekIzgara(rakam));
  const noron = Math.min(GIZLI, Math.max(1, Math.round(g['noron'] ?? VARSAYILAN_NORON)));
  return { rakam, izgara, noron, ...rakamIleri(izgara) };
}

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const h = hesapla(girdi);
  const w = noronAgirligi(h.noron - 1);
  // Isı haritasında küçük ağırlıklar da görünsün diye renk koyuluğu ağırlığın karekökü kadardır.
  const enBuyuk = Math.max(1e-9, ...w.map(Math.abs));
  const deger = { tahmin: h.tahmin, guven: h.guven * 100, noron: h.noron, hn: h.gizli[h.noron - 1] ?? 0, dolu: h.izgara.reduce((a, b) => a + b, 0) };
  const hesap = { rakam: h.rakam, ...ikinci(h.p, h.tahmin), ikinciP: ikinci(h.p, h.tahmin).ikinciP * 100, sifir: h.gizli.filter((v) => v === 0).length };
  const steps: Step[] = [
    { id: 'girdi', duration: 800, patch: { ...cizimIzgarasi(h.izgara, 'p'), ...yazi('girdi', YER.girdi.x + (N * YER.girdi.h) / 2, 'girdi') } },
    { id: 'vektor', duration: 800, patch: { 'kutu-vektor': { x: YER.girdi.x - 4, y: YER.girdi.y - 4, w: N * YER.girdi.h + 8, h: N * YER.girdi.h + 8 } } },
    {
      id: 'gizli',
      duration: 900,
      patch: {
        'kutu-vektor': null,
        ...gizliIzgara(h.gizli, YER.ortaUst, { dokun: 'h', vurgu: h.noron - 1 }),
        ...yazi('gizli', ORTA_X, 'gizli'),
        ...yazi('noron', ORTA_X, 'noron', YER.ortaUst.y + 78),
      },
    },
    { id: 'agirlik', duration: 900, patch: { ...kucukIzgara('agirlik', YER.ortaAlt, w.map((v) => Math.sign(v) * Math.sqrt(Math.abs(v) / enBuyuk)), 'isi'), ...yazi('agirlik', ORTA_X, 'agirlik', YER.ortaAlt.y - 10) } },
    { id: 'olasilik', duration: 900, patch: { ...cubuklar(h.p), ...yazi('olasilik', YER.cubuk.x + 56, 'olasilik') } },
    { id: h.guven >= 0.5 ? 'tahmin' : 'kararsiz', duration: 800, patch: cubuklar(h.p, h.tahmin) },
    { id: 'ozet', duration: 500 },
  ];
  return { timeline: { initial: { deger, hesap }, steps } };
}

export default konuTanimla({
  unite: 'sinir-agi',
  slug: 'rakam-tanima',
  sira: 11,
  sahne: { tur: 'piksel' },
  onKosul: ['sinir-agi/softmax', 'sinir-agi/egitim-dongusu'],
  ilgili: ['sinir-agi/kendin-ciz', 'evrisimli-aglar/evrisim-katmani'],
  girdiler: [
    { id: 'rakam', min: 0, max: 9, adim: 1, varsayilan: VARSAYILAN },
    ...pikselGirdileri(ornek),
    { id: 'noron', min: 1, max: GIZLI, adim: 1, varsayilan: VARSAYILAN_NORON },
  ],
  // Tek kalem: çizim ızgarasında hücreye dokunmak onu çevirir, gizli katmanda nörona dokunmak onu seçer.
  kalemler: ['cevir'],
  boya: (hedef, _kalem, g) => {
    const p = /^p(\d+)$/.exec(hedef);
    if (p) return { [pikselId(Number(p[1]))]: 1 - (izgaraOf(g, ornekIzgara(Math.round(g['rakam'] ?? VARSAYILAN)))[Number(p[1])] ?? 0) };
    const n = /^h(\d+)$/.exec(hedef);
    return n ? { noron: Number(n[1]) + 1 } : {};
  },
  uyarla: (eski, yeni) => (yeni['rakam'] !== eski['rakam'] ? { ...yeni, ...izgaraGirdisi(ornekIzgara(Math.round(yeni['rakam'] ?? VARSAYILAN))) } : { ...yeni }),
  uret,
  defter: {
    hesapla: (g) => {
      const h = hesapla(g);
      return [...h.gizli, ...h.p, h.tahmin];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'import json, math',
        '',
        'ag = json.load(open("agirlik.json"))',
        'w1, b1 = ag["w1"], ag["b1"]',
        'w2, b2 = ag["w2"], ag["b2"]',
        'x = [int(c) for s in cizim for c in s]',
        '',
        'h = [max(0, b1[j] + sum(',
        '     w1[j * 144 + i] * x[i]',
        '     for i in range(144)))',
        '     for j in range(32)]',
        'z = [b2[k] + sum(w2[k * 32 + j] * h[j]',
        '     for j in range(32))',
        '     for k in range(10)]',
        'e = [math.exp(v - max(z)) for v in z]',
        'p = [v / sum(e) for v in e]',
        'print(p.index(max(p)))',
      ],
      isaret: { girdi: [6], vektor: [6], gizli: [8, 9, 10, 11], agirlik: [4, 9], olasilik: [12, 13, 14, 15, 16], tahmin: [17], kararsiz: [17], ozet: [8, 12, 16] },
    },
    kutuphane: {
      kutuphane: 'PyTorch',
      satirlar: [
        'import torch',
        'from torch import nn',
        '',
        'ag = nn.Sequential(',
        '    nn.Flatten(),',
        '    nn.Linear(144, 32),',
        '    nn.ReLU(),',
        '    nn.Linear(32, 10))',
        'x = torch.tensor(cizim).float()',
        'p = torch.softmax(ag(x[None]), 1)',
        'print(p.argmax())',
      ],
      isaret: { girdi: [9], vektor: [5], gizli: [6, 7], agirlik: [6], olasilik: [10], tahmin: [11], kararsiz: [11], ozet: [4, 5, 6, 7, 8, 10] },
    },
  },
});
