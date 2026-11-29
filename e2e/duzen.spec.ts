import { expect, test, type Page } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';

// Yazılmış konuların Türkçe adresleri, konu.ts dosyalarındaki ünite ve slug alanlarından.
const kok = new URL('../icerik/', import.meta.url);
const konular = readdirSync(kok, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .flatMap((u) =>
    readdirSync(new URL(`${u.name}/`, kok), { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((k) => {
        const kaynak = readFileSync(new URL(`${u.name}/${k.name}/konu.ts`, kok), 'utf8');
        const unite = /unite:\s*'([^']+)'/.exec(kaynak)?.[1];
        const slug = /slug:\s*'([^']+)'/.exec(kaynak)?.[1];
        return `/${unite}/${slug}/`;
      }),
  );

// Tarayıcı hataları, konsol hataları ve CSP ihlalleri sayfa açılmadan dinlenmeye başlanır.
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

async function ac(page: Page, adres: string) {
  await page.goto(adres);
  // Ada hidrasyonu bitince ssr işareti kalkar; React sunucu çıktısını eşleştiremezse burada hata verir.
  await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
}

const kaymaz = (page: Page) =>
  page.evaluate(() => ({
    y: document.documentElement.scrollHeight - window.innerHeight,
    x: document.documentElement.scrollWidth - window.innerWidth,
  }));

async function gorunur(page: Page, secici: string) {
  const kutu = await page.locator(secici).first().boundingBox();
  const vp = page.viewportSize();
  return !!kutu && !!vp && kutu.y >= 0 && kutu.x >= 0 && kutu.y + kutu.height <= vp.height + 1 && kutu.x + kutu.width <= vp.width + 1 && kutu.height > 0;
}

for (const adres of konular) {
  test(`${adres} kaymıyor, sahne geniş, hata yok`, async ({ page }, info) => {
    const hatalar = hatalariTopla(page);
    await ac(page, adres);
    const telefon = info.project.name === 'telefon';
    const vp = page.viewportSize()!;

    // Sahne okunur büyüklükte. Telefonun tek sütun kuralı geniş ekranın ızgarasınca ezilmez: sahne dar bir şeride sıkışmaz.
    const sahne = (await page.locator('.masa-sahne').boundingBox())!;
    expect(sahne.width).toBeGreaterThan(telefon ? vp.width * 0.85 : 540);
    expect(sahne.height).toBeGreaterThan(telefon ? 190 : 330);
    if (telefon) expect(sahne.width / sahne.height).toBeGreaterThan(1.4);

    // Adım çizgisindeki düğmeler tıklanır; birleştirme çizgileri tıklamayı engellemez. Tıklama, çizginin geçtiği
    // yükseklikteki numaralı daireye yapılır: çizgi düğmenin üstüne binerse Playwright tıklamayı engellenmiş bulur.
    await page.locator('.adim-cizgisi .adim-no').nth(2).click();
    await expect(page.locator('.adim-cizgisi button').nth(2)).toHaveAttribute('aria-current', 'step');
    await page.locator('.adim-karti .ileri').click();
    await expect(page.locator('.adim-cizgisi button').nth(3)).toHaveAttribute('aria-current', 'step');
    await page.waitForTimeout(250);
    await page.screenshot({ path: `ekran/${info.project.name}${adres.replaceAll('/', '-')}duzen.png` });

    const k = await kaymaz(page);
    expect(k.y).toBeLessThanOrEqual(0);
    expect(k.x).toBeLessThanOrEqual(0);

    for (const s of ['.masa-sahne', '.adim-cizgisi', '.adim-karti h2', '.adim-dugmeleri', '.sekme-satiri']) {
      expect(await gorunur(page, s), s).toBe(true);
    }
    // Sekme adları ve kod satırları kartın genişliğine sığar, yana taşmaz.
    const tasma = (s: string) => page.locator(s).first().evaluate((e) => e.scrollWidth - e.clientWidth);
    expect(await tasma('.sekme-satiri'), 'sekmeler').toBeLessThanOrEqual(1);
    if (!telefon) expect(await tasma('.panel-govde'), 'kod').toBeLessThanOrEqual(1);
    expect(hatalar).toEqual([]);
  });

  test(`${adres} sorular kaydırmadan görünüyor`, async ({ page }) => {
    const hatalar = hatalariTopla(page);
    await ac(page, adres);
    await page.locator('.sekme-satiri [role="tab"]').nth(4).click();
    const govde = page.locator('.panel-govde');
    await expect(govde.locator('.kendini-sina')).toBeVisible();
    const toplam = await page.locator('.soru-gezinme .sayac').innerText().then((t) => Number(/\/\s*(\d+)|of\s*(\d+)/.exec(t)?.slice(1).find(Boolean)));
    expect(toplam).toBeGreaterThan(0);
    for (let i = 0; i < toplam; i++) {
      // Soru, bütün seçenekler ve Kontrol et düğmesi ekranda; panelin içinde kaydırma yok.
      expect(await gorunur(page, '.soru-karti legend'), `soru ${i + 1}`).toBe(true);
      const secenekler = page.locator('.soru-karti .secenek');
      for (let j = 0; j < (await secenekler.count()); j++) {
        const kutu = (await secenekler.nth(j).boundingBox())!;
        expect(kutu.y + kutu.height, `soru ${i + 1} seçenek ${j + 1}`).toBeLessThanOrEqual(page.viewportSize()!.height + 1);
      }
      expect(await gorunur(page, '.soru-karti > button'), `soru ${i + 1} Kontrol et`).toBe(true);
      const ic = await govde.evaluate((e) => e.scrollHeight - e.clientHeight);
      expect(ic, `soru ${i + 1} iç kaydırma`).toBeLessThanOrEqual(1);
      if (i < toplam - 1) await page.locator('.soru-gezinme button').last().click();
    }
    expect((await kaymaz(page)).y).toBeLessThanOrEqual(0);
    expect(hatalar).toEqual([]);
  });
}

test('son adımda ileri düğmesi sıradaki konuya gider', async ({ page }) => {
  await ac(page, '/arama/bfs/');
  await page.locator('.adim-cizgisi button').last().click();
  const ileri = page.locator('.adim-karti a.ileri');
  await expect(ileri).toHaveAttribute('href', '/arama/dfs');
  await ileri.click();
  await expect(page).toHaveURL(/\/arama\/dfs\/?$/);
});

test('labirentte seçilen hücrenin bilgisi adım kartında açılır', async ({ page }) => {
  await ac(page, '/arama/uniform-cost/');
  // Satır 1, sütun 4 çamurlu bir hücre; sahnede kök (40, 36), hücre 40 birim. Çizim kutuya oranını koruyarak
  // sığdığı için ekrandaki nokta SVG'nin kendi dönüşümüyle bulunur.
  const nokta = await page.locator('.labirent-sahnesi').evaluate((svg) => {
    const p = new DOMPoint(40 + 3 * 40 + 20, 36 + 20).matrixTransform((svg as SVGSVGElement).getScreenCTM()!);
    return { x: p.x, y: p.y };
  });
  await page.mouse.click(nokta.x, nokta.y);
  await expect(page.locator('.secim-kutusu')).toContainText('Satır 1, sütun 4');
  await expect(page.locator('.secim-kutusu')).toContainText('Çamur');
  expect((await kaymaz(page)).y).toBeLessThanOrEqual(0);
});

test('dar ekranda konu ağacı Konular düğmesiyle açılır ve kapanır', async ({ page }, info) => {
  test.skip(info.project.name !== 'telefon', 'geniş ekranda ağaç hep açık');
  await ac(page, '/arama/bfs/');
  const agac = page.locator('#konu-agaci');
  await expect(agac).toBeHidden();
  await page.getByRole('button', { name: 'Konular' }).click();
  await expect(agac).toBeVisible();
  await expect(agac.locator('a[aria-current="page"]')).toHaveText('BFS');
  await page.keyboard.press('Escape');
  await expect(agac).toBeHidden();
});

test('İngilizce konu sayfası da kaymıyor', async ({ page }) => {
  const hatalar = hatalariTopla(page);
  await ac(page, '/en/search/a-star/');
  expect((await kaymaz(page)).y).toBeLessThanOrEqual(0);
  await expect(page.locator('.adim-karti .ileri')).toContainText('Next');
  expect(hatalar).toEqual([]);
});
