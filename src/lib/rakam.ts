import type { Girdi } from './konu.ts';
import AGIRLIK from './rakam-agirlik.json';
import ORNEKLER from './rakam-ornekleri.json';

// Rakam tanıyan ağ: 12 × 12 siyah beyaz ızgara, 144 girdi, 32 ReLU gizli nöron, 10 softmax çıktı. Ağırlıklar
// scripts/rakam_egit.py ile şablonlardan üretilmiş çizimlerde eğitildi ve üç basamağa yuvarlandı.
export const N = 12;
export const KUTU = 10;
export const GIZLI = AGIRLIK.gizli;
const W1: readonly number[] = AGIRLIK.w1;
const B1: readonly number[] = AGIRLIK.b1;
const W2: readonly number[] = AGIRLIK.w2;
const B2: readonly number[] = AGIRLIK.b2;

// Her rakamın örnek çizimi: 12 satır, satırda 0 boş, 1 dolu.
export const ORNEK: Readonly<Record<string, readonly string[]>> = ORNEKLER;
export const ornekIzgara = (rakam: number): number[] => (ORNEK[String(rakam)] ?? ORNEK['0'] ?? []).flatMap((s) => [...s].map(Number));

export const pikselId = (i: number) => `p${i}`;

// Izgara girdileri: her hücre bir girdi, panelde görünmez, sahnede çizilir.
export const pikselGirdileri = (izgara: readonly number[]): Girdi[] =>
  Array.from({ length: N * N }, (_, i) => ({ id: pikselId(i), min: 0, max: 1, adim: 1, varsayilan: izgara[i] ?? 0, gizli: true }));

export const izgaraOf = (g: Readonly<Record<string, number>>, varsayilan: readonly number[]): number[] =>
  Array.from({ length: N * N }, (_, i) => (Math.round(g[pikselId(i)] ?? varsayilan[i] ?? 0) >= 1 ? 1 : 0));

export const izgaraGirdisi = (izgara: readonly number[]): Record<string, number> => Object.fromEntries(izgara.map((v, i) => [pikselId(i), v]));

// Dolu hücrelerin kutusu; boş ızgarada null.
export function kutuOf(izgara: readonly number[]) {
  let [r0, r1, c0, c1] = [N, -1, N, -1];
  izgara.forEach((v, i) => {
    if (!v) return;
    const [r, c] = [Math.floor(i / N), i % N];
    [r0, r1, c0, c1] = [Math.min(r0, r), Math.max(r1, r), Math.min(c0, c), Math.max(c1, c)];
  });
  return r1 < 0 ? null : { r0, r1, c0, c1 };
}

// Ortalama: kutunun uzun kenarı KUTU olacak biçimde büyütülür ya da küçültülür ve ortaya konur. Küçültmede hedef
// hücre, karşılık gelen kaynak hücrelerden biri doluysa dolar. Hesap tam sayıyla yapılır, eğitim betiğiyle aynıdır.
export function ortala(izgara: readonly number[]): number[] {
  const yeni = new Array<number>(N * N).fill(0);
  const k = kutuOf(izgara);
  if (!k) return yeni;
  const [h, w] = [k.r1 - k.r0 + 1, k.c1 - k.c0 + 1];
  const m = Math.max(h, w);
  const bol = (a: number, b: number) => Math.floor(a / b);
  const [nh, nw] = [Math.max(1, bol(2 * h * KUTU + m, 2 * m)), Math.max(1, bol(2 * w * KUTU + m, 2 * m))];
  const [or, oc] = [bol(N - nh, 2), bol(N - nw, 2)];
  for (let i = 0; i < nh; i++) {
    const rs = k.r0 + bol(i * m, KUTU);
    const re = Math.max(rs, Math.min(k.r1, k.r0 + bol((i + 1) * m + KUTU - 1, KUTU) - 1));
    for (let j = 0; j < nw; j++) {
      const cs = k.c0 + bol(j * m, KUTU);
      const ce = Math.max(cs, Math.min(k.c1, k.c0 + bol((j + 1) * m + KUTU - 1, KUTU) - 1));
      let dolu = 0;
      for (let r = rs; r <= re && !dolu; r++) for (let c = cs; c <= ce && !dolu; c++) dolu = izgara[r * N + c] ?? 0;
      yeni[(or + i) * N + oc + j] = dolu;
    }
  }
  return yeni;
}

// İleri geçiş. Toplamlar sabitten başlayıp girdi sırasıyla birikir; defterdeki Python aynı sırayla toplar.
export function rakamIleri(x: readonly number[]) {
  const gizli: number[] = [];
  for (let j = 0; j < GIZLI; j++) {
    let z = B1[j] ?? 0;
    for (let i = 0; i < N * N; i++) z += (W1[j * N * N + i] ?? 0) * (x[i] ?? 0);
    gizli.push(Math.max(0, z));
  }
  const logit: number[] = [];
  for (let k = 0; k < 10; k++) {
    let z = B2[k] ?? 0;
    for (let j = 0; j < GIZLI; j++) z += (W2[k * GIZLI + j] ?? 0) * (gizli[j] ?? 0);
    logit.push(z);
  }
  const enBuyuk = Math.max(...logit);
  const us = logit.map((z) => Math.exp(z - enBuyuk));
  const S = us.reduce((a, b) => a + b, 0);
  const p = us.map((u) => u / S);
  const tahmin = p.indexOf(Math.max(...p));
  return { gizli, logit, p, tahmin, guven: p[tahmin] ?? 0 };
}

// Bir gizli nöronun 144 girdi ağırlığı: ızgaranın hangi hücrelerine baktığını gösterir.
export const noronAgirligi = (j: number): number[] => W1.slice(j * N * N, (j + 1) * N * N);
