const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto('http://127.0.0.1:8123/#/home');
  const completed = {};
  ['ch1','ch2','ch3','ch4','ch5','ch6','ch7','ch8','ch9','ch11','ch12','ch13'].forEach((id) => { completed[id] = true; });
  await page.evaluate((c) => localStorage.setItem('se-study-v1', JSON.stringify({ completed: c, last: null, final: null, missed: [] })), completed);
  await page.goto('http://127.0.0.1:8123/#/exam');
  await page.reload();
  await page.waitForSelector('.exam-questions');
  for (let i = 1; i <= 15; i++) {
    await page.locator('.exam-option[data-exam-q="ex' + i + '"]').first().click();
  }
  await page.locator('[data-action="submit-exam"]').click();
  await page.waitForSelector('.exam-result');
  console.log('score', await page.locator('.score-center strong').textContent());
  console.log('review items', await page.locator('.review-item').count());
  console.log('result h2', (await page.locator('.exam-result h2').textContent()).trim());
  await page.locator('[data-action="retake-exam"]').click();
  await page.waitForSelector('.exam-questions');
  console.log('retake ok', await page.locator('.exam-questions').count());
  await browser.close();
})();
