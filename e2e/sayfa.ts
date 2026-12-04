import type { Page } from '@playwright/test';

// Sayfayı açar ve konu sayfasındaki React adasının hazır olmasını bekler. Sayfa yüklendi sayıldığında adanın kodu
// daha inmemiş olabilir, makine yüklüyken bu an uzar; o arada gelen tıklama ya da sürükleme hiçbir şey yapmaz ve test
// yanlış yerde düşer. Astro, React kökünü kurduktan sonra adanın ssr işaretini kaldırır; bundan sonra gelen
// tıklamayı React, ada henüz tam canlanmamışsa önce onu canlandırarak işler. Adanın kodu yüklenemezse işaret hiç
// kalkmaz ve test burada zaman aşımıyla düşer. Adası olmayan sayfada bekleme hemen biter.
export async function ac(page: Page, adres: string): Promise<void> {
  await page.goto(adres);
  await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
}
