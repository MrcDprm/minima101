import { type Uretec, tohumluUretec } from './rastgele.ts';
import { ARALIK, uygunluk } from './yerel-arama.ts';

// Genetik algoritmanın ayarları. Her birey 8 bitlik bir kromozomdur; bitler 0 ile 255 arasında bir tam sayı,
// o da arazide 0 ile 10 arasında bir konum verir.
export const GA = { nufus: 8, bit: 8, nesil: 8, turnuva: 2 } as const;
const EN_BUYUK = 2 ** GA.bit - 1;

export const tamSayisi = (kromozom: string): number => parseInt(kromozom, 2);
export const coz = (kromozom: string): number => (tamSayisi(kromozom) / EN_BUYUK) * (ARALIK.max - ARALIK.min) + ARALIK.min;
export const bireyUygunlugu = (kromozom: string): number => uygunluk(coz(kromozom));

// Dizideki en büyük değerin sırası; eşitlikte önce gelen kazanır.
export function enBuyuguSec(degerler: readonly number[]): number {
  let enIyi = 0;
  degerler.forEach((v, i) => {
    if (v > (degerler[enIyi] ?? -Infinity)) enIyi = i;
  });
  return enIyi;
}

// Rulet çarkı: her bireyin seçilme olasılığı uygunluğuyla orantılı.
export function ruletOlasiliklari(uygunluklar: readonly number[]): number[] {
  const toplam = uygunluklar.reduce((a, b) => a + b, 0);
  return uygunluklar.map((u) => u / toplam);
}

// Sıralama: en iyi birey n, en kötüsü 1 puan alır; olasılık puanla orantılı. Uygunluğun büyüklüğü değil
// yalnızca sırası önemlidir. Eşit uygunlukta önce gelen birey üst sırayı alır.
export function siraOlasiliklari(uygunluklar: readonly number[]): number[] {
  const n = uygunluklar.length;
  const sira = uygunluklar.map((_, i) => i).sort((a, b) => (uygunluklar[b] ?? 0) - (uygunluklar[a] ?? 0) || a - b);
  const puan = new Array<number>(n).fill(0);
  sira.forEach((birey, i) => {
    puan[birey] = n - i;
  });
  const toplam = (n * (n + 1)) / 2;
  return puan.map((p) => p / toplam);
}

// Çarkın 0 ile 1 arasındaki bir noktası hangi dilime düşer: birikimli olasılığı bu noktayı ilk geçen birey.
export function dilimBul(olasiliklar: readonly number[], nokta: number): number {
  let birikim = 0;
  for (let i = 0; i < olasiliklar.length; i++) {
    birikim += olasiliklar[i] ?? 0;
    if (nokta < birikim) return i;
  }
  return olasiliklar.length - 1;
}

// k boyutlu turnuvada en iyi bireyin seçilme olasılığı: k çekilişin en az birinde çıkması yeter.
export const turnuvadaEnIyi = (n: number, k: number): number => 1 - ((n - 1) / n) ** k;

export interface Turnuva {
  readonly adaylar: readonly number[];
  readonly kazanan: number;
}

// Turnuva: k birey rastgele çekilir, aynı birey iki kez çekilebilir; en uygunu kazanır.
export function turnuvaSec(uygunluklar: readonly number[], k: number, r: Uretec): Turnuva {
  const adaylar = Array.from({ length: k }, () => r.tamsayi(0, uygunluklar.length - 1));
  const kazanan = adaylar[enBuyuguSec(adaylar.map((a) => uygunluklar[a] ?? 0))] ?? 0;
  return { adaylar, kazanan };
}

// Tek noktalı çaprazlama: kesim noktasından sonraki bitler takas edilir.
export const caprazla = (a: string, b: string, kesim: number): [string, string] => [a.slice(0, kesim) + b.slice(kesim), b.slice(0, kesim) + a.slice(kesim)];

// Mutasyon: her bit oran olasılıkla ters çevrilir. Çevrilen bitlerin sırası da döner.
export function mutasyon(kromozom: string, oran: number, r: Uretec): { kromozom: string; degisen: number[] } {
  const degisen: number[] = [];
  const bitler = [...kromozom].map((b, i) => {
    if (r.sayi() < oran) {
      degisen.push(i);
      return b === '1' ? '0' : '1';
    }
    return b;
  });
  return { kromozom: bitler.join(''), degisen };
}

// İlk neslin ilk çocuğunun nasıl doğduğu; sahne bu adımları tek tek anlatır.
export interface IlkCocuk {
  readonly anne: Turnuva;
  readonly baba: Turnuva;
  readonly kesim: number;
  readonly caprazlanmis: string;
  readonly mutasyonlu: string;
  readonly degisen: readonly number[];
}

// Genetik algoritma. Her nesilde en iyi birey olduğu gibi kalır; geri kalan her yer için turnuvayla iki ebeveyn
// seçilir, tek noktadan çaprazlanır ve çocuk mutasyona uğrar. nesiller[0] başlangıç nüfusu, nesiller[g] g. nesil.
// Rastgele sayıların sırası: başlangıçta her bit için bir sayı; her çocukta iki turnuva, kesim noktası ve
// çocuğun her biti için bir sayı.
export function evrim(mutasyonOrani: number, tohum: number): { nesiller: string[][]; ilkCocuk: IlkCocuk } {
  const r = tohumluUretec(tohum);
  const baslangic = Array.from({ length: GA.nufus }, () => Array.from({ length: GA.bit }, () => (r.sayi() < 0.5 ? '1' : '0')).join(''));
  const nesiller = [baslangic];
  let ilkCocuk: IlkCocuk | null = null;
  for (let g = 0; g < GA.nesil; g++) {
    const nufus = nesiller[g] ?? baslangic;
    const uygun = nufus.map(bireyUygunlugu);
    const yeni = [nufus[enBuyuguSec(uygun)] ?? ''];
    while (yeni.length < GA.nufus) {
      const anne = turnuvaSec(uygun, GA.turnuva, r);
      const baba = turnuvaSec(uygun, GA.turnuva, r);
      const kesim = r.tamsayi(1, GA.bit - 1);
      const [caprazlanmis] = caprazla(nufus[anne.kazanan] ?? '', nufus[baba.kazanan] ?? '', kesim);
      const m = mutasyon(caprazlanmis, mutasyonOrani, r);
      ilkCocuk ??= { anne, baba, kesim, caprazlanmis, mutasyonlu: m.kromozom, degisen: m.degisen };
      yeni.push(m.kromozom);
    }
    nesiller.push(yeni);
  }
  if (!ilkCocuk) throw new Error('nüfus en az iki birey olmalı');
  return { nesiller, ilkCocuk };
}

// Gerçek sayılı genetik algoritma: kromozom bit dizisi değil sayı dizisidir, örneğin bir ağın ağırlıkları.
// Seçim, elitizm ve tek noktalı çaprazlama yukarıdakiyle aynı; mutasyon bit çevirmek yerine gene normal
// dağılımdan küçük bir sayı ekler.
export const GERCEK_GA = { nufus: 20, nesil: 100, turnuva: 2, baslangic: 1 } as const;

export interface GercekCocuk {
  readonly anne: Turnuva;
  readonly baba: Turnuva;
  readonly kesim: number;
  readonly caprazlanmis: readonly number[];
  readonly mutasyonlu: readonly number[];
  readonly degisen: readonly number[];
}

// Rastgele sayıların sırası: başlangıçta her gen için bir sayı, −1 ile 1 arasında; her çocukta iki turnuva,
// kesim noktası ve her gen için bir sayı, gen mutasyona uğrarsa ardından bir normal sayı.
export function gercekEvrim(
  gen: number,
  uygunlukOf: (kromozom: readonly number[]) => number,
  oran: number,
  sapma: number,
  tohum: number,
): { nesiller: number[][][]; ilkCocuk: GercekCocuk } {
  const r = tohumluUretec(tohum);
  const { nufus: N, nesil, turnuva, baslangic: B } = GERCEK_GA;
  const ilk = Array.from({ length: N }, () => Array.from({ length: gen }, () => r.aralik(-B, B)));
  const nesiller = [ilk];
  let ilkCocuk: GercekCocuk | null = null;
  for (let g = 0; g < nesil; g++) {
    const nufus = nesiller[g] ?? ilk;
    const uygun = nufus.map(uygunlukOf);
    const yeni = [nufus[enBuyuguSec(uygun)] ?? []];
    while (yeni.length < N) {
      const anne = turnuvaSec(uygun, turnuva, r);
      const baba = turnuvaSec(uygun, turnuva, r);
      const kesim = r.tamsayi(1, gen - 1);
      const caprazlanmis = [...(nufus[anne.kazanan] ?? []).slice(0, kesim), ...(nufus[baba.kazanan] ?? []).slice(kesim)];
      const degisen: number[] = [];
      const mutasyonlu = caprazlanmis.map((x, i) => {
        if (r.sayi() >= oran) return x;
        degisen.push(i);
        return x + r.normal(0, sapma);
      });
      ilkCocuk ??= { anne, baba, kesim, caprazlanmis, mutasyonlu, degisen };
      yeni.push(mutasyonlu);
    }
    nesiller.push(yeni);
  }
  if (!ilkCocuk) throw new Error('nüfus en az iki birey olmalı');
  return { nesiller, ilkCocuk };
}
