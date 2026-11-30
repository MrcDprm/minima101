import { expect, test, type Page } from '@playwright/test';
import { readdirSync } from 'node:fs';

// Yazılmış konu sayısı: icerik altındaki konu klasörleri.
const kok = new URL('../icerik/', import.meta.url);
const yazilmis = readdirSync(kok, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .reduce((t, u) => t + readdirSync(new URL(`${u.name}/`, kok), { withFileTypes: true }).filter((d) => d.isDirectory()).length, 0);

function hatalariTopla(page: Page): string[] {
  const hatalar: string[] = [];
  page.on('pageerror', (e) => hatalar.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') hatalar.push(m.text());
  });
  return hatalar;
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (e) => console.error(`CSP ${e.violatedDirective} ${e.blockedURI}`));
  });
});

const tasma = (page: Page) =>
  page.evaluate(() => ({ y: document.documentElement.scrollHeight - window.innerHeight, x: document.documentElement.scrollWidth - window.innerWidth }));

async function ekrandaMi(page: Page, secici: string): Promise<string[]> {
  return page.locator(secici).evaluateAll((els) =>
    els
      .map((e, i) => ({ i, b: e.getBoundingClientRect(), t: e.textContent?.trim() ?? '' }))
      .filter(({ b }) => b.width === 0 || b.top < 0 || b.left < 0 || b.bottom > window.innerHeight + 1 || b.right > window.innerWidth + 1)
      .map(({ t }) => t),
  );
}

for (const adres of ['/', '/en']) {
  test(`${adres} ana sayfa kaymıyor, bütün üniteler görünüyor`, async ({ page }, info) => {
    const hatalar = hatalariTopla(page);
    await page.goto(adres);
    await page.screenshot({ path: `ekran/${info.project.name}-anasayfa${adres === '/' ? '' : '-en'}.png` });
    const t = await tasma(page);
    expect(t.y).toBeLessThanOrEqual(0);
    expect(t.x).toBeLessThanOrEqual(0);

    if (info.project.name === 'masaustu') {
      // Geniş ekranda 130 konunun hepsi ekranda; dizin yana yeni sütun açmaz.
      await expect(page.locator('.konu-akisi li')).toHaveCount(130);
      expect(await ekrandaMi(page, '.konu-akisi li'), 'ekran dışında kalan konular').toEqual([]);
      const dizin = await page.locator('.pafta-dizin').evaluate((e) => e.scrollWidth - e.clientWidth);
      expect(dizin).toBeLessThanOrEqual(1);
      await expect(page.locator('.konu-akisi .hazir a')).toHaveCount(yazilmis);
    } else {
      // Telefonda 13 ünite kutucuğu ekranda; birine dokununca konuları alttan açılan panelde.
      await expect(page.locator('.pafta-kutular li')).toHaveCount(13);
      expect(await ekrandaMi(page, '.pafta-kutular li'), 'ekran dışında kalan kutucuklar').toEqual([]);
      await page.locator('.pafta-kutular a').nth(1).click();
      const panel = page.locator('#u-2');
      await expect(panel).toBeVisible();
      await expect(panel.locator('.konu-akisi li')).toHaveCount(10);
      expect(await ekrandaMi(page, '#u-2 .pafta-kapat')).toEqual([]);
      expect((await tasma(page)).y).toBeLessThanOrEqual(0);
      await panel.locator('.pafta-kapat').click();
      await expect(panel).toBeHidden();
    }
    expect(hatalar).toEqual([]);
  });
}

test('hazır bir konuya tıklanınca konu sayfası açılır', async ({ page }, info) => {
  await page.goto('/');
  if (info.project.name === 'telefon') await page.locator('.pafta-kutular a').first().click();
  await page.locator('#u-1 .hazir a').first().click();
  await expect(page).toHaveURL(/\/matematik\/vektor\/?$/);
});
