const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  let badImages = 0;
  const ids = ['ch1','ch2','ch3','ch4','ch5','ch6','ch7','ch8','ch9','ch11','ch12','ch13'];
  for (const id of ids) {
    for (let step = 0; step < 4; step++) {
      await page.goto('http://127.0.0.1:8123/#/lesson/' + id + '/' + step);
      await page.waitForSelector('.step-title');
      await page.waitForFunction(() => Array.from(document.images).every((im) => im.complete));
      const title = (await page.locator('.step-title').textContent()).trim();
      if (step === 3) {
        const q = await page.locator('.question').count();
        if (q !== 5) errors.push(id + ' quiz count ' + q);
      }
      const imgs = await page.locator('img').evaluateAll((list) => list.map((im) => ({ src: im.getAttribute('src'), ok: im.complete && im.naturalWidth > 0 })));
      imgs.forEach((im) => { if (!im.ok) { badImages++; errors.push('image failed ' + im.src); } });
      const imageAudit = await page.locator('img').evaluateAll((list) => list.map((im) => ({
        src: im.getAttribute('src'),
        width: Number(im.getAttribute('width')),
        height: Number(im.getAttribute('height')),
        naturalWidth: im.naturalWidth,
        naturalHeight: im.naturalHeight,
        loading: im.getAttribute('loading'),
        fetchpriority: im.getAttribute('fetchpriority'),
        inFigure: !!im.closest('.figure-card')
      })));
      const badSizeAttrs = imageAudit.filter((im) => im.width !== im.naturalWidth || im.height !== im.naturalHeight);
      const badFormat = imageAudit.filter((im) => !im.src.endsWith('.webp'));
      const badLoading = imageAudit.filter((im) => im.inFigure && (im.loading !== 'eager' || im.fetchpriority !== 'high'));
      if (badSizeAttrs.length) errors.push(id + ' step ' + step + ' image size attrs mismatch ' + badSizeAttrs.map((im) => im.src).join(', '));
      if (badFormat.length) errors.push(id + ' step ' + step + ' non-WebP image ' + badFormat.map((im) => im.src).join(', '));
      if (badLoading.length) errors.push(id + ' step ' + step + ' figure not eager/high priority ' + badLoading.map((im) => im.src).join(', '));
      console.log(id, step, title, 'imgs', imgs.length);
    }
  }
  await page.goto('http://127.0.0.1:8123/#/atlas');
  await page.waitForSelector('.atlas-card');
  console.log('atlas cards', await page.locator('.atlas-card').count());
  for (let i = 0; i < 9; i++) {
    await page.locator('.atlas-card').nth(i).click();
    await page.waitForSelector('.modal-dialog .modal-table');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(80);
  }
  await page.goto('http://127.0.0.1:8123/#/papers');
  await page.waitForSelector('.papers-page');
  console.log('paper cards', await page.locator('.paper-card').count(), 'groups', await page.locator('.paper-group').count());
  console.log('bad images', badImages);
  console.log('errors', errors.length ? errors : 'none');
  await browser.close();
})();
