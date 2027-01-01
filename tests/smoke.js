const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push('console: ' + msg.text());
  });

  const base = 'http://127.0.0.1:8123/';
  await page.goto(base + '#/home');
  await page.waitForSelector('.home-hero');
  console.log('home title:', await page.title());
  console.log('module cards:', await page.locator('.module-card').count());
  console.log('chapter 9 card:', await page.locator('.module-card', { hasText: '实现技术' }).count());
  const theme = await page.evaluate(() => {
    const rootStyle = getComputedStyle(document.documentElement);
    const bodyStyle = getComputedStyle(document.body);
    return {
      blue: rootStyle.getPropertyValue('--blue').trim(),
      blueSoft: rootStyle.getPropertyValue('--blue-soft').trim(),
      paper: rootStyle.getPropertyValue('--paper').trim(),
      background: bodyStyle.backgroundImage,
      footerLinks: document.querySelectorAll('.site-footer a').length,
      sideLinks: document.querySelectorAll('.side-links a').length
    };
  });
  console.log('theme:', JSON.stringify(theme));
  if (theme.blue !== '#002fa7') throw new Error('Klein blue theme is not applied: ' + theme.blue);
  if (theme.blueSoft !== '#ebeef8') throw new Error('pale Klein tint is not applied: ' + theme.blueSoft);
  if (theme.paper !== '#f7f3ea') throw new Error('paper color is not restored: ' + theme.paper);
  if (!theme.background.includes('0, 47, 167')) throw new Error('Klein blue body gradient is missing');
  if (theme.footerLinks < 4) throw new Error('footer links are missing');
  if (theme.sideLinks < 1) throw new Error('sidebar license link is missing');
  const homeImages = await page.locator('img').evaluateAll((list) => list.map((im) => ({
    width: im.getAttribute('width'),
    height: im.getAttribute('height'),
    loading: im.getAttribute('loading')
  })));
  console.log('home images:', homeImages.length, 'with dimensions:', homeImages.filter((im) => im.width && im.height).length);
  if (!homeImages.length || homeImages.some((im) => !im.width || !im.height)) throw new Error('home images must declare width and height');
  if (homeImages.some((im) => im.loading !== 'eager')) throw new Error('home images must load eagerly');

  // 结课重点页
  await page.goto(base + '#/summary');
  await page.waitForSelector('.summary-card');
  const summaryCards = await page.locator('.summary-card').count();
  const summaryExamRows = await page.locator('.summary-exam tbody tr').count();
  console.log('summary cards:', summaryCards, 'exam rows:', summaryExamRows);
  if (summaryCards !== 12) throw new Error('expected 12 summary cards, got ' + summaryCards);
  if (summaryExamRows !== 3) throw new Error('expected 3 exam type rows, got ' + summaryExamRows);

  // 章节内导航与排序游戏
  await page.goto(base + '#/lesson/ch1/2');
  await page.waitForSelector('.sort-game');
  console.log('sort chips:', await page.locator('.sort-chip').count());
  const sortOrder = ['识别危机的表现', '从技术与管理两方面找原因', '用工程化方法分阶段管理', '在变化中做评审与改进'];
  for (const item of sortOrder) {
    await page.locator('.sort-chip', { hasText: item }).click();
  }
  console.log('sort feedback:', await page.locator('.sort-feedback').textContent());
  const tocLinks = await page.locator('.toc-link').count();
  const priorityPanels = await page.locator('.lesson-priority').count();
  console.log('lesson toc links:', tocLinks, 'priority panels:', priorityPanels);
  if (tocLinks < 2) throw new Error('in-step table of contents is missing on the long step');
  if (priorityPanels !== 1) throw new Error('lesson priority panel is missing');

  // 章节小测与完成
  await page.goto(base + '#/lesson/ch1/3');
  await page.waitForSelector('.quiz');
  const chapterPapers = await page.locator('.chapter-papers').count();
  const paperChips = await page.locator('.paper-chip').count();
  console.log('chapter papers:', chapterPapers, 'chips:', paperChips);
  if (chapterPapers !== 1) throw new Error('chapter exam brief is missing');
  if (paperChips !== 9) throw new Error('expected 9 chapter exam chips, got ' + paperChips);
  await page.locator('.question[data-q="ch1-q1"] .option[data-index="2"]').click();
  await page.locator('.question[data-q="ch1-q2"] .option[data-index="3"]').click();
  await page.locator('.question[data-q="ch1-q3"] .option[data-index="1"]').click();
  await page.locator('.question[data-q="ch1-q4"] .option[data-index="3"]').click();
  await page.locator('.question[data-q="ch1-q5"] .option[data-index="3"]').click();
  console.log('finish box before complete:', (await page.locator('#finishBox').textContent()).replace(/\s+/g, ' ').trim().slice(0, 40));
  await page.locator('[data-action="complete"]').click();
  await page.waitForTimeout(200);
  console.log('finish box after complete:', (await page.locator('#finishBox').textContent()).replace(/\s+/g, ' ').trim().slice(0, 40));

  // 代码题的原题代码块
  await page.goto(base + '#/lesson/ch6/3');
  await page.waitForSelector('.quiz');
  const codeBlocks = await page.locator('.question[data-q="ch6-q4"] .question-code').count();
  console.log('code question blocks:', codeBlocks);
  if (codeBlocks !== 1) throw new Error('code question is missing its code block');

  // 回到首页，检查进度
  await page.goto(base + '#/home');
  await page.waitForSelector('.home-hero');
  console.log('top progress:', (await page.locator('#topProgress').textContent()).replace(/\s+/g, ' ').trim());

  // 图鉴弹窗：九种标准图直接内联 SVG，不请求缩略图
  await page.goto(base + '#/atlas');
  await page.waitForSelector('.atlas-card');
  const atlasDiagrams = await page.locator('.atlas-thumb .diagram-svg').count();
  const atlasRaster = await page.locator('.atlas-thumb img').count();
  const atlasTextNodes = await page.locator('.atlas-thumb .diagram-svg text').count();
  console.log('atlas inline diagrams:', atlasDiagrams, 'raster images:', atlasRaster, 'text nodes:', atlasTextNodes);
  if (atlasDiagrams !== 9) throw new Error('expected 9 inline atlas diagrams, got ' + atlasDiagrams);
  if (atlasRaster !== 0) throw new Error('atlas thumbnails should not request raster images');
  if (atlasTextNodes < 100) throw new Error('atlas SVG diagrams lost their text nodes');
  await page.locator('.atlas-card').first().click();
  await page.waitForSelector('.modal-dialog .modal-table');
  const modalDiagram = await page.locator('.modal-dialog .modal-diagram svg').evaluate((svg) => ({
    texts: svg.querySelectorAll('text').length,
    embedded: svg.querySelectorAll('image').length,
    width: svg.getAttribute('width'),
    height: svg.getAttribute('height'),
    title: svg.textContent.includes('用例图')
  }));
  console.log('atlas modal SVG:', JSON.stringify(modalDiagram));
  if (modalDiagram.texts < 5 || modalDiagram.embedded !== 0) throw new Error('zoomed diagram should be text-only inline SVG');
  if (!modalDiagram.width || !modalDiagram.height) throw new Error('zoomed diagram must declare width and height');
  if (!modalDiagram.title) throw new Error('zoomed diagram is missing the use-case title');
  console.log('atlas modal title:', await page.locator('.modal-title').textContent());
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);
  console.log('modal hidden:', await page.locator('#modal').getAttribute('hidden') !== null);

  // 知识地图也以内联 SVG 渲染，不请求位图
  await page.goto(base + '#/lesson/ch1/0');
  await page.waitForSelector('.figure-diagram svg');
  const mapInfo = await page.locator('.figure-card').first().evaluate((card) => {
    const svg = card.querySelector('.figure-diagram svg');
    return {
      texts: svg.querySelectorAll('text').length,
      embedded: svg.querySelectorAll('image').length,
      hasImg: !!card.querySelector('img'),
      title: svg.textContent.includes('软件工程概述')
    };
  });
  console.log('knowledge map inline:', JSON.stringify(mapInfo));
  if (mapInfo.hasImg) throw new Error('knowledge map should render inline SVG, not an image');
  if (mapInfo.texts < 20 || mapInfo.embedded !== 0 || !mapInfo.title) throw new Error('knowledge map SVG is malformed');
  await page.locator('.figure-diagram').first().click();
  await page.waitForSelector('.modal-dialog .modal-diagram svg');
  const zoomedMap = await page.locator('.modal-dialog .modal-diagram svg').evaluate((svg) => ({
    texts: svg.querySelectorAll('text').length,
    embedded: svg.querySelectorAll('image').length
  }));
  if (zoomedMap.texts < 20 || zoomedMap.embedded !== 0) throw new Error('zoomed knowledge map is malformed');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);

  // 章节内的内联 SVG 同样可以点击放大
  await page.goto(base + '#/lesson/ch3/2');
  await page.waitForSelector('.figure-diagram svg');
  await page.locator('.figure-diagram').first().click();
  await page.waitForSelector('.modal-dialog .modal-diagram svg');
  const chapterDiagram = await page.locator('.modal-dialog .modal-diagram svg').evaluate((svg) => ({
    texts: svg.querySelectorAll('text').length,
    width: svg.getAttribute('width'),
    height: svg.getAttribute('height')
  }));
  if (chapterDiagram.texts < 5 || !chapterDiagram.width || !chapterDiagram.height) throw new Error('zoomed chapter diagram is malformed');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);

  // 考研真题按章页
  await page.goto(base + '#/papers');
  await page.waitForSelector('.papers-page');
  const paperCards = await page.locator('.paper-card').count();
  const paperGroups = await page.locator('.paper-group').count();
  const paperFilters = await page.locator('.paper-filter-row').count();
  console.log('paper cards:', paperCards, 'groups:', paperGroups, 'filters:', paperFilters);
  if (paperCards !== 89) throw new Error('expected 89 paper cards, got ' + paperCards);
  if (paperGroups !== 12) throw new Error('expected 12 paper groups, got ' + paperGroups);
  if (paperFilters !== 4) throw new Error('expected 4 paper filter rows, got ' + paperFilters);
  const hiddenCorrect = await page.locator('.paper-card:not(.open) .paper-option.right').count();
  const notesOutsideAnswer = await page.locator('.paper-note').evaluateAll((list) => list.filter((n) => !n.closest('.paper-answer')).length);
  console.log('closed correct highlights:', hiddenCorrect, 'notes outside answers:', notesOutsideAnswer);
  if (hiddenCorrect !== 0) throw new Error('closed paper cards show the correct option highlight');
  if (notesOutsideAnswer !== 0) throw new Error('paper notes must only appear inside the answer panel');
  const firstPaper = page.locator('.paper-card').first();
  await firstPaper.locator('.paper-toggle').click();
  await page.waitForTimeout(450);
  if (!(await firstPaper.evaluate((el) => el.classList.contains('open')))) throw new Error('paper answer did not open');
  const openCorrect = await page.locator('.paper-card.open .paper-option.right').count();
  if (openCorrect !== 1) throw new Error('open paper card should highlight exactly one correct option');
  await page.locator('[data-paper-filter="level"][data-paper-value="master"]').click();
  await page.waitForTimeout(360);
  const masterPaperCards = await page.locator('.paper-card').count();
  console.log('master paper cards:', masterPaperCards);
  if (masterPaperCards !== 20) throw new Error('expected 20 master-level paper cards, got ' + masterPaperCards);
  await page.locator('[data-action="paper-reset"]').click();
  await page.waitForFunction(() => location.hash === '#/papers' && document.querySelectorAll('.paper-card').length === 89);
  await page.goto(base + '#/papers/ch4');
  await page.waitForSelector('.paper-group#papers-ch4');
  const ch4PaperCards = await page.locator('.paper-card').count();
  console.log('ch4 paper cards:', ch4PaperCards);
  if (ch4PaperCards !== 7) throw new Error('expected 7 chapter 4 paper cards, got ' + ch4PaperCards);

  // 期末模拟锁定
  await page.goto(base + '#/exam');
  await page.waitForSelector('.exam-lock');
  console.log('exam lock:', (await page.locator('.exam-lock h2').textContent()).trim());

  // 注入完成状态，测试期末解锁与交卷
  const completed = {};
  ['ch1','ch2','ch3','ch4','ch5','ch6','ch7','ch8','ch9','ch11','ch12','ch13'].forEach((id) => { completed[id] = true; });
  await page.evaluate((completed) => {
    localStorage.setItem('se-study-v1', JSON.stringify({ completed, last: null, final: null, missed: [] }));
  }, completed);
  await page.reload();
  await page.waitForSelector('.exam-questions');
  if (await page.locator('.exam-format-note').count() !== 1) throw new Error('exam format note is missing');
  const examAnswers = [2,1,1,2,1,1,0,1,1,2,1,3,0,1,1];
  for (let i = 0; i < examAnswers.length; i++) {
    await page.locator(`.exam-option[data-exam-q="ex${i + 1}"][data-exam-i="${examAnswers[i]}"]`).click();
  }
  await page.locator('[data-action="submit-exam"]').click();
  await page.waitForSelector('.exam-result');
  console.log('exam score:', await page.locator('.score-center strong').textContent());
  console.log('exam review items:', await page.locator('.review-item').count());

  // 手机宽度
  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await mobile.goto(base + '#/home');
  await mobile.waitForSelector('.home-hero');
  const overflow = await mobile.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  console.log('mobile overflow px:', overflow);
  await mobile.screenshot({ path: '_mobile_home.png', fullPage: true });

  // Markdown 文档编码
  const docsPage = await browser.newPage();
  const docs = {
    'README.md': '软工研习社',
    'CONTRIBUTING.md': '参与贡献',
    'NOTICE.md': '版权与内容声明'
  };
  for (const [name, needle] of Object.entries(docs)) {
    await docsPage.goto(base + name);
    const charset = await docsPage.evaluate(() => document.characterSet);
    const text = await docsPage.locator('body').innerText();
    if (charset !== 'UTF-8') throw new Error(name + ' is decoded as ' + charset);
    if (!text.includes(needle)) throw new Error(name + ' content is not readable');
  }
  await docsPage.close();
  console.log('docs encoding: UTF-8');

  console.log('errors:', errors.length ? errors : 'none');
  if (errors.length) throw new Error('browser errors: ' + errors.join('; '));
  await browser.close();
})();
