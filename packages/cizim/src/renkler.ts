// Levhanın sabit renkleri. Levha her iki temada da açık kalır, bu yüzden bunlar CSS değişkeni değil sabittir.
export const RENK = {
  levha: '#f4f6f1',
  uzakTepe: '#dce2d6',
  murekkep: '#22302b',
  soluk: '#4e5d55',
  rota: '#b5452f',
  gol: '#4f7fa0',
  pirinc: '#d3a62a',
  // Toprak tonları açıktan koyuya; değer arttıkça koyulaşır.
  toprak: ['#ede6cf', '#d8c9a1', '#c5ae80', '#ae9268', '#957a5b', '#7e6550'],
} as const;

// 0-1 arasındaki bir değeri toprak tonuna çevirir.
export function toprakTonu(deger: number): string {
  const i = Math.round(Math.min(1, Math.max(0, deger)) * (RENK.toprak.length - 1));
  return RENK.toprak[i] ?? RENK.toprak[0];
}
