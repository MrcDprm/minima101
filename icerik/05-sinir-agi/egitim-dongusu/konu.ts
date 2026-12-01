import type { StatePatch, Step } from '@root101/cekirdek';
import { konuTanimla, type Uretim } from '@/lib/konu.ts';
import { beklenenOf, EKSEN_KAPI, kapiBoya, kapiGirdileri, kapiUyarla, noktalar } from '@/lib/perceptron-konusu.ts';
import { tohumluUretec } from '@/lib/rastgele.ts';
import { zeminOf } from '@/lib/siniflandirma.ts';
import { agCikti, egit, KAPI_GIRDI, rastgeleAg, type Anlik } from '@/lib/sinir.ts';

// Eğitim döngüsü: ileri yayılım, kayıp, geri yayılım, güncelleme; bu dört adım binlerce kez tekrarlanır. Dört kapı
// noktasında gizli katmanlı küçük bir ağ eğitilir. Sahne eğitimin beş anını gösterir: toplam epok sayısının
// 1/16'sı, 1/8'i, 1/4'ü, yarısı ve sonu. Zemin ağın kararıdır; yanlış sınıflanan noktaların çevresinde halka durur.
const VARSAYILAN = 3;

export function anlar(toplam: number): number[] {
  return [0, ...[16, 8, 4, 2, 1].map((k) => Math.round(toplam / k))];
}

export function hesapla(g: Readonly<Record<string, number>>) {
  const y = beklenenOf(g, VARSAYILAN);
  const gizli = Math.round(g['gizli'] ?? 3);
  const lr = g['lr'] ?? 2;
  const toplam = Math.round(g['epok'] ?? 800);
  const tohum = Math.round(g['tohum'] ?? 1);
  const bas = rastgeleAg(gizli, tohumluUretec(tohum).sayi);
  return { y, gizli, lr, toplam, tohum, anliklar: egit(y, bas, lr, anlar(toplam)) };
}

function goster(a: Anlik, y: readonly number[]): StatePatch {
  const patch: Record<string, StatePatch[string]> = { zemin: zeminOf(EKSEN_KAPI, (x, yy) => (agCikti(a.p, x, yy) >= 0.5 ? 1 : 0)) };
  KAPI_GIRDI.forEach(([x, yy], i) => {
    const yanlis = ((a.cikti[i] ?? 0) >= 0.5 ? 1 : 0) !== y[i];
    patch[`elips-h${i}`] = yanlis ? { x, y: yy, rx: 0.13, ry: 0.13, renk: 'pirinc' } : null;
  });
  return { ...patch, deger: { epok: a.epok, kayip: a.kayip, dogru: a.dogru } };
}

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const h = hesapla(girdi);
  const [ilk, ...sonraki] = h.anliklar;
  const son = h.anliklar[h.anliklar.length - 1]!;
  const deger = { epok: 0, kayip: ilk?.kayip ?? 0, dogru: ilk?.dogru ?? 0 };
  const hesap = { gizli: h.gizli, lr: h.lr, toplam: h.toplam, tohum: h.tohum, ilkKayip: ilk?.kayip ?? 0, sonKayip: son.kayip };
  const steps: Step[] = [
    { id: 'veri', duration: 700, patch: noktalar(h.y) },
    { id: 'baslangic', duration: 900, patch: ilk ? goster(ilk, h.y) : {} },
    { id: 'dongu', duration: 700 },
    ...sonraki.map((a, k) => ({ id: `egit@${k + 1}`, duration: 900, patch: goster(a, h.y) })),
    { id: son.dogru === 4 ? 'ogrendi' : 'takildi', duration: 700 },
    { id: 'ozet', duration: 500 },
  ];
  return { timeline: { initial: { deger, hesap }, steps } };
}

export default konuTanimla({
  unite: 'sinir-agi',
  slug: 'egitim-dongusu',
  sira: 10,
  sahne: { tur: 'veri', veri: EKSEN_KAPI },
  onKosul: ['sinir-agi/geri-yayilim', 'ornekten-ogrenmek/gradyan-inisi'],
  ilgili: ['sinir-agi/xor', 'sinir-agi/rakam-tanima'],
  girdiler: [
    ...kapiGirdileri(VARSAYILAN).filter((g) => g.id === 'kapi' || /^y\d$/.test(g.id)),
    { id: 'gizli', min: 2, max: 4, adim: 1, varsayilan: 3 },
    { id: 'lr', min: 0.1, max: 5, adim: 0.1, varsayilan: 2 },
    { id: 'epok', min: 100, max: 3000, adim: 100, varsayilan: 800 },
    { id: 'tohum', min: 1, max: 20, adim: 1, varsayilan: 1 },
  ],
  kalemler: ['cevir'],
  boya: kapiBoya,
  uyarla: kapiUyarla,
  uret,
  defter: {
    hesapla: (g) => {
      const h = hesapla(g);
      return [...h.anliklar.map((a) => a.kayip), ...h.anliklar.map((a) => a.dogru), ...(h.anliklar[h.anliklar.length - 1]?.cikti ?? [])];
    },
  },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'X = [(0, 0), (0, 1), (1, 0), (1, 1)]',
        'Y = [{y0:t}, {y1:t}, {y2:t}, {y3:t}]',
        'ag = rastgele_ag({gizli:t}, {tohum:t})',
        '',
        'for epok in range({epok:t}):',
        '    g = sifir_gradyan(ag)',
        '    for x, t in zip(X, Y):',
        '        h, y = ileri(ag, x)',
        '        geri(ag, g, x, h, y - t)',
        '    for k in ag:',
        '        ag[k] -= {lr} * g[k] / 4',
        '',
        'print(kayip(ag, X, Y))',
      ],
      isaret: {
        veri: [1, 2],
        baslangic: [3],
        dongu: [5, 6, 7, 8, 9, 10, 11],
        egit: [5, 8, 9, 11],
        ogrendi: [13],
        takildi: [3, 13],
        ozet: [5, 8, 9, 11],
      },
    },
    kutuphane: {
      kutuphane: 'PyTorch',
      satirlar: [
        'import torch',
        'from torch import nn',
        '# X: dört girdi, Y: dört hedef',
        '',
        'ag = nn.Sequential(',
        '    nn.Linear(2, {gizli:t}),',
        '    nn.Sigmoid(),',
        '    nn.Linear({gizli:t}, 1))',
        'opt = torch.optim.SGD(',
        '    ag.parameters(), lr={lr})',
        'kayip = nn.BCEWithLogitsLoss()',
        'for epok in range({epok:t}):',
        '    opt.zero_grad()',
        '    L = kayip(ag(X), Y)',
        '    L.backward()',
        '    opt.step()',
      ],
      isaret: {
        veri: [3],
        baslangic: [5, 6, 7, 8],
        dongu: [12, 13, 14, 15, 16],
        egit: [12, 14, 15, 16],
        ogrendi: [14],
        takildi: [5, 10],
        ozet: [13, 14, 15, 16],
      },
    },
  },
});
