import type { StatePatch, Step } from '@root101/cekirdek';
import { konuTanimla, esitMi, type Alet, type Uretim } from '@/lib/konu.ts';

// Tek ağırlıklı bir kayıp: dibi w = 3'te, en düşük değeri 0,5.
export const kayip = (w: number): number => (w - 3) ** 2 + 0.5;
export const egim = (w: number): number => 2 * (w - 3);
export const ADIM_SAYISI = 8;
// Eğim bundan küçükken top bayrağa yakındır; ok bayrakla çakışmasın diye gösterilmez.
export const OK_ESIGI = 3;
const ok = (w: number) => (Math.abs(egim(w)) >= OK_ESIGI ? { w, g: egim(w) } : null);

// Gradyan inişinin bütün ağırlık değerleri: ilk eleman başlangıç, sonrakiler her adımın sonucu.
export function inis(w0: number, lr: number, n = ADIM_SAYISI): number[] {
  const ws = [w0];
  for (let i = 0; i < n; i++) {
    const w = ws[i] ?? w0;
    ws.push(w - lr * egim(w));
  }
  return ws;
}

export function uret(girdi: Readonly<Record<string, number>>): Uretim {
  const w0 = girdi['w0'] ?? -1;
  const lr = girdi['lr'] ?? 0.2;
  const ws = inis(w0, lr);
  const w = (i: number) => ws[i] ?? w0;
  const deger = (i: number) => ({ adim: i, w: w(i), lr, grad: egim(w(i)), kayip: kayip(w(i)) });
  // Hesap kutusu, i. adımda yapılan hesabı gösterir: önceki w ve eğimden yeni w.
  const hesap = (i: number) => ({ wOnce: w(i - 1), gOnce: egim(w(i - 1)), wYeni: w(i) });
  const ilerle = (i: number): StatePatch => ({
    top: { w: w(i) },
    [`iz-${i - 1}`]: { w: w(i - 1) },
    [`nokta-${i}`]: { i, kayip: kayip(w(i)) },
    deger: deger(i),
    hesap: hesap(i),
  });

  const steps: Step[] = [
    { id: 'baslangic', duration: 400 },
    ok(w0) ? { id: 'egim', patch: { egim: ok(w0) } } : { id: 'duz' },
    { id: 'adim', duration: 1100, patch: { ...ilerle(1), egim: null } },
  ];
  for (let i = 2; i <= ADIM_SAYISI; i++) {
    steps.push({ id: `tekrar@${i}`, duration: 1000, patch: { ...ilerle(i), egim: ok(w(i)) } });
  }

  const son = w(ADIM_SAYISI);
  const dibe = Math.abs(son - 3) < 0.15;
  const kacti = Math.abs(son - 3) > Math.abs(w0 - 3);
  steps.push({ id: dibe ? 'dip' : kacti ? 'kacti' : 'yavas', duration: 500, patch: { egim: null } });

  const uyari = lr > 1 ? 'buyuk' : lr > 0.5 ? 'zikzak' : !dibe ? 'kucuk' : undefined;
  return {
    timeline: {
      initial: {
        top: { w: w0 },
        grafik: { n: ADIM_SAYISI, ust: Math.max(kayip(w0), 1) },
        'nokta-0': { i: 0, kayip: kayip(w0) },
        deger: deger(0),
        hesap: { wOnce: w0, gOnce: egim(w0), wYeni: w(1) },
      },
      steps,
    },
    ...(uyari ? { uyari } : {}),
  };
}

// Başlangıç noktası yamaçta kaydırılır. Top oradayken halka topun çevresinde, top ilerleyince yüzeyde durur.
const baslangicAleti: Alet = {
  id: 'w0',
  girdiler: ['w0'],
  yon: 'x',
  yer: (g, f) => {
    const w0 = g['w0'] ?? 0;
    const top = f['top']?.['w'];
    return { x: w0, top: typeof top === 'number' && esitMi(top, w0) };
  },
  tasi: (n) => ({ w0: n.x }),
};

export default konuTanimla({
  unite: 'ornekten-ogrenmek',
  slug: 'gradyan-inisi',
  sira: 6,
  sahne: { tur: 'arazi', arazi: { wMin: -2, wMax: 8, yMax: 25, f: kayip } },
  onKosul: ['matematik/turev', 'ornekten-ogrenmek/kayip-fonksiyonu'],
  ilgili: ['ornekten-ogrenmek/ogrenme-orani', 'ornekten-ogrenmek/cok-degiskenli-regresyon', 'derin-egitim/momentum'],
  girdiler: [
    { id: 'lr', min: 0.01, max: 1.1, adim: 0.01, varsayilan: 0.2 },
    { id: 'w0', min: -2, max: 8, adim: 0.1, varsayilan: -1 },
  ],
  aletler: [baslangicAleti],
  uret,
  defter: { hesapla: (g) => inis(g['w0'] ?? -1, g['lr'] ?? 0.2) },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        'def kayip(w):',
        '    return (w - 3) ** 2 + 0.5',
        '',
        'def egim(w):',
        '    return 2 * (w - 3)',
        '',
        'w = {w0}',
        'lr = {lr}',
        'for adim in range(8):',
        '    grad = egim(w)',
        '    w = w - lr * grad',
        '    print(adim + 1, w, kayip(w))',
      ],
      isaret: { baslangic: [7, 8], egim: [10], adim: [11], tekrar: [9, 10, 11, 12] },
    },
    kutuphane: {
      kutuphane: 'PyTorch',
      satirlar: [
        'import torch',
        '',
        'w = torch.tensor({w0},',
        '                 requires_grad=True)',
        'opt = torch.optim.SGD([w], lr={lr})',
        'for adim in range(8):',
        '    kayip = (w - 3) ** 2 + 0.5',
        '    opt.zero_grad()',
        '    kayip.backward()',
        '    opt.step()',
      ],
      isaret: { baslangic: [3, 4, 5], egim: [7, 8, 9], adim: [10], tekrar: [6, 7, 8, 9, 10] },
    },
  },
});
