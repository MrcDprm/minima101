import { tohumluUretec } from './rastgele.ts';

// 7. ünitenin kümeleme algoritmaları: k-means ve k-means++ başlangıcı, küme içi kareler toplamı, siluet, DBSCAN.
// Hepsi iki boyutlu noktalarla çalışır; uzaklık Öklid uzaklığıdır.
export type Nokta = readonly [number, number];

// Küme renkleri: k en fazla 4. Veri tahtası hem noktaları hem zemini bu sırayla boyar; zemin yazısındaki 0, 1, 2, 3
// harfleri bu listenin sırasıdır.
export const KUME_RENK = ['gol', 'rota', 'pirinc', 'toprak'] as const;
export const kumeRengi = (c: number): string => KUME_RENK[c] ?? 'murekkep';

export const uzaklik2 = (a: Nokta, b: Nokta) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
export const uzaklik = (a: Nokta, b: Nokta) => Math.sqrt(uzaklik2(a, b));

// En yakın merkezin sırası; eşitlikte sırası küçük olan.
export function enYakin(p: Nokta, merkezler: readonly Nokta[]): number {
  let en = 0;
  for (let c = 1; c < merkezler.length; c++) if (uzaklik2(p, merkezler[c]!) < uzaklik2(p, merkezler[en]!)) en = c;
  return en;
}

// Küme içi kareler toplamı: her noktanın kendi merkezine uzaklığının karesi, toplanır. k-means bunu küçültür.
export const kareler = (noktalar: readonly Nokta[], atama: readonly number[], merkezler: readonly Nokta[]) =>
  noktalar.reduce((s, p, i) => s + uzaklik2(p, merkezler[atama[i] ?? 0] ?? p), 0);

export type Baslangic = 'rastgele' | 'arti';

// İlk merkezler. Rastgele: k ayrı nokta eşit olasılıkla seçilir; seçilmiş bir sıra gelirse yeniden çekilir.
// k-means++: ilk merkez rastgele bir nokta; sonrakiler, en yakın merkeze uzaklığının karesiyle orantılı olasılıkla.
// Uzak noktalar daha çok seçilir, merkezler verinin farklı yerlerinden başlar. Bütün noktalar seçilmiş merkezlerin
// üstündeyse, örneğin hepsi aynı yere sürüklenmişse, sonraki merkez yine rastgele bir noktadır.
export function baslangic(noktalar: readonly Nokta[], k: number, yontem: Baslangic, tohum: number): number[] {
  const r = tohumluUretec(tohum);
  const n = noktalar.length;
  const rastgeleSira = () => Math.min(n - 1, Math.floor(r.sayi() * n));
  const secilen: number[] = [];
  if (yontem === 'rastgele') {
    while (secilen.length < Math.min(k, n)) {
      const i = rastgeleSira();
      if (!secilen.includes(i)) secilen.push(i);
    }
    return secilen;
  }
  secilen.push(rastgeleSira());
  while (secilen.length < Math.min(k, n)) {
    const d = noktalar.map((p) => Math.min(...secilen.map((s) => uzaklik2(p, noktalar[s]!))));
    const toplam = d.reduce((a, b) => a + b, 0);
    if (toplam <= 0) {
      secilen.push(rastgeleSira());
      continue;
    }
    const s = r.sayi() * toplam;
    let birikim = 0;
    let secim = n - 1;
    for (let i = 0; i < n; i++) {
      birikim += d[i]!;
      if (s < birikim) {
        secim = i;
        break;
      }
    }
    secilen.push(secim);
  }
  return secilen;
}

export interface KmeansTuru {
  // Bu turda kullanılan merkezler, atama, atamadan sonra kaydırılmış merkezler.
  readonly once: Nokta[];
  readonly atama: number[];
  readonly sonra: Nokta[];
  // Önceki tura göre küme değiştiren nokta sayısı; ilk turda bütün noktalar.
  readonly degisen: number;
  // Atamadan sonra eski merkezlerle ve merkezler kaydıktan sonra kareler toplamı.
  readonly karelerOnce: number;
  readonly karelerSonra: number;
  // Bu turda boş kalan bir küme var mı; boş kümenin merkezi yerinde kalır.
  readonly bos: boolean;
}

export interface KmeansSonucu {
  readonly ilk: number[];
  readonly turlar: KmeansTuru[];
  readonly atama: number[];
  readonly merkezler: Nokta[];
  readonly kareler: number;
  // Atamalar değişmeyince durdu mu; durmadıysa tur sınırına ulaştı.
  readonly yakinsadi: boolean;
}

export const KMEANS_TUR = 20;

// Lloyd algoritması: her nokta en yakın merkeze atanır, her merkez kendi noktalarının ortalamasına kayar. Atamalar
// bir önceki turla aynı olunca durur; o turun kaydı tutulmaz, çünkü hiçbir şey değişmemiştir.
export function kmeans(noktalar: readonly Nokta[], k: number, yontem: Baslangic, tohum: number, enFazla = KMEANS_TUR): KmeansSonucu {
  const ilk = baslangic(noktalar, k, yontem, tohum);
  let merkezler: Nokta[] = ilk.map((i) => noktalar[i]!);
  let atama: number[] = [];
  const turlar: KmeansTuru[] = [];
  let yakinsadi = false;
  for (let t = 0; t < enFazla; t++) {
    const yeni = noktalar.map((p) => enYakin(p, merkezler));
    if (t > 0 && yeni.every((c, i) => c === atama[i])) {
      yakinsadi = true;
      break;
    }
    const degisen = t === 0 ? noktalar.length : yeni.filter((c, i) => c !== atama[i]).length;
    const sonra = merkezler.map((m, c): Nokta => {
      const uyeler = noktalar.filter((_, i) => yeni[i] === c);
      if (uyeler.length === 0) return m;
      return [uyeler.reduce((s, p) => s + p[0], 0) / uyeler.length, uyeler.reduce((s, p) => s + p[1], 0) / uyeler.length];
    });
    turlar.push({
      once: merkezler,
      atama: yeni,
      sonra,
      degisen,
      karelerOnce: kareler(noktalar, yeni, merkezler),
      karelerSonra: kareler(noktalar, yeni, sonra),
      bos: merkezler.some((_, c) => !yeni.includes(c)),
    });
    atama = yeni;
    merkezler = sonra;
  }
  return { ilk, turlar, atama, merkezler, kareler: kareler(noktalar, atama, merkezler), yakinsadi };
}

// k-means++ ile 1'den deneme sayısına kadar her tohumla bir kez çalıştırır, kareler toplamı en küçük olanı döndürür;
// eşitlikte önceki tohum. scikit-learn'ün n_init seçeneği aynı işi yapar.
export const DENEME = 10;
export function enIyiKmeans(noktalar: readonly Nokta[], k: number, deneme = DENEME): KmeansSonucu {
  let en = kmeans(noktalar, k, 'arti', 1);
  for (let t = 2; t <= deneme; t++) {
    const s = kmeans(noktalar, k, 'arti', t);
    if (s.kareler < en.kareler) en = s;
  }
  return en;
}

// Siluet: her nokta için a kendi kümesindeki öteki noktalara ortalama uzaklık, b en yakın öteki kümenin noktalarına
// ortalama uzaklık; s = (b − a) / max(a, b). Tek noktalı kümede ya da tek bir dolu küme varsa s = 0.
export function siluetNoktasi(noktalar: readonly Nokta[], atama: readonly number[], i: number): { a: number; b: number; s: number } {
  const p = noktalar[i]!;
  const c = atama[i]!;
  const kumeler = [...new Set(atama)];
  const kendi = noktalar.filter((_, j) => j !== i && atama[j] === c);
  if (kendi.length === 0 || kumeler.length < 2) return { a: 0, b: 0, s: 0 };
  const a = kendi.reduce((t, q) => t + uzaklik(p, q), 0) / kendi.length;
  let b = Infinity;
  for (const d of kumeler) {
    if (d === c) continue;
    const oteki = noktalar.filter((_, j) => atama[j] === d);
    b = Math.min(b, oteki.reduce((t, q) => t + uzaklik(p, q), 0) / oteki.length);
  }
  const m = Math.max(a, b);
  return { a, b, s: m > 0 ? (b - a) / m : 0 };
}

export function siluet(noktalar: readonly Nokta[], atama: readonly number[]): { ort: number; s: number[] } {
  const s = noktalar.map((_, i) => siluetNoktasi(noktalar, atama, i).s);
  return { ort: s.reduce((t, v) => t + v, 0) / Math.max(1, s.length), s };
}

// Siluet ortalaması en büyük olan k; eşitlikte küçük k. s[0], k = 2'nin değeridir.
export function enIyiSiluet(s: readonly number[]): number {
  let en = 0;
  for (let i = 1; i < s.length; i++) if (s[i]! > s[en]! + 1e-12) en = i;
  return en + 2;
}

// Dirsek: ilk ve son k'nın kareler toplamı düz bir çizgiyle birleştirilir; dirsek, toplamı bu çizginin en çok
// altında kalan k'dır. Eşitlikte küçük k. w[0], k = 1'in değeridir. İkinci farka bakan kural, düşüşler
// geometrik azaldığında hep k = 2'yi seçer; bu kural gözün gördüğü kırılmayı bulur.
export function dirsek(w: readonly number[]): number {
  const n = w.length;
  const [a, z] = [w[0]!, w[n - 1]!];
  let en = 1;
  let enBosluk = -Infinity;
  for (let k = 1; k <= n; k++) {
    const bosluk = a + ((z - a) * (k - 1)) / (n - 1) - w[k - 1]!;
    if (bosluk > enBosluk + 1e-9) {
      enBosluk = bosluk;
      en = k;
    }
  }
  return en;
}

// Uzaklığı r'den küçük ya da eşit olan noktaları birbirine bağlayınca oluşan gruplar. sirali: büyükten küçüğe,
// eşit boyda ilk noktası önce gelen; her grubun noktaları sıralı.
export function baglantiliGruplar(noktalar: readonly Nokta[], r: number): { sayi: number; sirali: number[][] } {
  const ata = noktalar.map((_, i) => i);
  const kok = (i: number): number => {
    while (ata[i] !== i) i = ata[i]!;
    return i;
  };
  for (let i = 0; i < noktalar.length; i++) {
    for (let j = 0; j < i; j++) if (uzaklik(noktalar[i]!, noktalar[j]!) <= r + 1e-9) ata[kok(i)] = kok(j);
  }
  const gruplar = new Map<number, number[]>();
  noktalar.forEach((_, i) => gruplar.set(kok(i), [...(gruplar.get(kok(i)) ?? []), i]));
  const sirali = [...gruplar.values()].sort((a, b) => b.length - a.length || a[0]! - b[0]!);
  return { sayi: sirali.length, sirali };
}

// En yalnız nokta: en yakın komşusu en uzakta olan. i nokta, j en yakın komşusu, d aralarındaki uzaklık; eşitlikte
// sırası küçük olan.
export function enYalniz(noktalar: readonly Nokta[]): { i: number; j: number; d: number } {
  let en = { i: 0, j: 0, d: -1 };
  noktalar.forEach((p, i) => {
    let yakin = { j: i, d: Infinity };
    noktalar.forEach((q, j) => {
      if (j !== i && uzaklik(p, q) < yakin.d) yakin = { j, d: uzaklik(p, q) };
    });
    if (yakin.d > en.d) en = { i, ...yakin };
  });
  return en;
}

// ε komşuluğu: uzaklığı ε'dan küçük ya da ona eşit olan noktalar, noktanın kendisi dahil.
export const komsular = (noktalar: readonly Nokta[], i: number, eps: number): number[] =>
  noktalar.flatMap((q, j) => (uzaklik(noktalar[i]!, q) <= eps + 1e-9 ? [j] : []));

export interface DbscanSonucu {
  // Her noktanın kümesi; −1 gürültü.
  readonly etiket: number[];
  readonly cekirdek: boolean[];
  readonly kumeSayisi: number;
}

// DBSCAN: ε komşuluğunda en az minPts nokta olan nokta çekirdektir. Noktalar sırayla gezilir; kümesi olmayan
// bir çekirdek yeni bir küme açar ve küme, çekirdekten çekirdeğe komşuluklar üzerinden büyür. Çekirdeğin
// komşusu olan ama kendisi çekirdek olmayan nokta sınır noktasıdır, ona ilk ulaşan kümeye girer. Hiçbir kümeye
// girmeyen nokta gürültüdür.
export function dbscan(noktalar: readonly Nokta[], eps: number, minPts: number): DbscanSonucu {
  const komsu = noktalar.map((_, i) => komsular(noktalar, i, eps));
  const cekirdek = komsu.map((k) => k.length >= minPts);
  const etiket = noktalar.map(() => -1);
  let c = 0;
  for (let i = 0; i < noktalar.length; i++) {
    if (!cekirdek[i] || etiket[i] !== -1) continue;
    etiket[i] = c;
    const kuyruk = [i];
    while (kuyruk.length > 0) {
      const j = kuyruk.shift()!;
      for (const q of komsu[j]!) {
        if (etiket[q] !== -1) continue;
        etiket[q] = c;
        if (cekirdek[q]) kuyruk.push(q);
      }
    }
    c++;
  }
  return { etiket, cekirdek, kumeSayisi: c };
}
