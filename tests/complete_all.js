const { chromium } = require('playwright');
const fs = require('fs');

(async () => {
  const workflow = fs.readFileSync('.github/workflows/pages.yml', 'utf8');
  if (!workflow.includes('diagrams.js')) throw new Error('Pages workflow does not deploy diagrams.js');
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto('http://127.0.0.1:8123/#/home');
  const quizzes = await page.evaluate(() => MODULES.map((m) => ({
    id: m.id,
    title: m.title,
    num: m.num,
    quiz: m.steps[3].quiz.map((q) => ({ id: q.id, answer: q.answer }))
  })));
  const totalQuestions = quizzes.reduce((n, m) => n + m.quiz.length, 0);
  console.log('modules', quizzes.length, 'questions', totalQuestions);
  if (quizzes.length !== 12) throw new Error('expected 12 modules, got ' + quizzes.length);
  if (totalQuestions !== 60) throw new Error('expected 60 quiz questions, got ' + totalQuestions);
  const coverage = await page.evaluate(() => ({
    examTotal: EXAM.questions.length,
    examChapters: new Set(EXAM.questions.map((q) => q.chapter)).size,
    sourced: MODULES.flatMap((m) => m.steps[3].quiz).concat(EXAM.questions).filter((q) => q.source).length,
    summaryChapters: SUMMARY.chapters.length,
    summaryExamTypes: SUMMARY.examTypes.length,
    summaryCoversModules: MODULES.every((m) => SUMMARY.chapters.some((c) => c.id === m.id))
  }));
  console.log('exam coverage:', JSON.stringify(coverage));
  if (coverage.examTotal !== 15) throw new Error('expected 15 exam questions, got ' + coverage.examTotal);
  if (coverage.examChapters !== 12) throw new Error('expected exam to cover 12 chapters, got ' + coverage.examChapters);
  if (coverage.sourced !== 38) throw new Error('expected 38 sourced questions, got ' + coverage.sourced);
  if (coverage.summaryChapters !== 12) throw new Error('expected 12 summary chapters, got ' + coverage.summaryChapters);
  if (coverage.summaryExamTypes !== 3) throw new Error('expected 3 exam types, got ' + coverage.summaryExamTypes);
  if (!coverage.summaryCoversModules) throw new Error('summary page is missing a main-course chapter');
  const paperCoverage = await page.evaluate(() => {
    const all = [...PAPERS.questions, ...PAPERS.analysis];
    const chapters = [...new Set(all.flatMap((q) => q.chapters))];
    return {
      mcq: PAPERS.questions.length,
      analysis: PAPERS.analysis.length,
      badAnswers: PAPERS.questions.filter((q) => typeof q.answer !== 'number' || q.answer < 0 || q.answer >= q.options.length).length,
      missingChapters: chapters.filter((id) => !MODULES.some((m) => m.id === id)),
      coveredChapters: chapters.filter((id) => MODULES.some((m) => m.id === id)).length,
      levels: [...new Set(all.map((q) => q.level))].sort()
    };
  });
  console.log('paper coverage:', JSON.stringify(paperCoverage));
  if (paperCoverage.mcq !== 77) throw new Error('expected 77 single-choice paper questions, got ' + paperCoverage.mcq);
  if (paperCoverage.analysis !== 12) throw new Error('expected 12 analysis paper questions, got ' + paperCoverage.analysis);
  if (paperCoverage.badAnswers !== 0) throw new Error('paper question has an invalid answer index');
  if (paperCoverage.missingChapters.length) throw new Error('paper questions reference unknown chapters: ' + paperCoverage.missingChapters.join(', '));
  if (paperCoverage.coveredChapters !== 12) throw new Error('expected paper questions to cover 12 chapters, got ' + paperCoverage.coveredChapters);
  if (paperCoverage.levels.length !== 4) throw new Error('expected 4 paper mastery levels, got ' + paperCoverage.levels.join(', '));
  const imageCoverage = await page.evaluate(() => {
    const refs = new Set(['assets/img/cover.webp']);
    for (const m of MODULES) {
      for (const s of m.steps) {
        for (const b of (s.blocks || [])) {
          if (b.type === 'figure') refs.add(b.src);
        }
      }
    }
    for (const d of ATLAS) refs.add(d.image);
    const sources = [...refs];
    return {
      sources: sources.length,
      nonWebp: sources.filter((src) => !src.endsWith('.webp')),
      unsized: sources.filter((src) => !IMAGE_SIZES[src]),
      unusedSizes: Object.keys(IMAGE_SIZES).filter((src) => !refs.has(src))
    };
  });
  console.log('image coverage:', JSON.stringify(imageCoverage));
  if (imageCoverage.nonWebp.length) throw new Error('image references are not WebP: ' + imageCoverage.nonWebp.join(', '));
  if (imageCoverage.unsized.length) throw new Error('image references missing dimensions: ' + imageCoverage.unsized.join(', '));
  if (imageCoverage.unusedSizes.length) throw new Error('unused image size entries: ' + imageCoverage.unusedSizes.join(', '));
  const diagramCoverage = await page.evaluate(() => {
    const diagrams = typeof DIAGRAMS === 'undefined' ? {} : DIAGRAMS;
    const sources = new Set(['assets/img/cover.webp']);
    for (const m of MODULES) {
      for (const s of m.steps) {
        for (const b of (s.blocks || [])) {
          if (b.type === 'figure') sources.add(b.src);
        }
      }
    }
    for (const d of ATLAS) sources.add(d.image);
    const issues = [];
    for (const [src, markup] of Object.entries(diagrams)) {
      if (!sources.has(src)) issues.push(src + ' is not referenced by a figure or atlas entry');
      const doc = new DOMParser().parseFromString(markup, 'image/svg+xml');
      const svg = doc.querySelector('svg');
      if (!svg) { issues.push(src + ' is not valid SVG'); continue; }
      if (!svg.querySelector('text')) issues.push(src + ' has no text nodes');
      if (svg.querySelector('image')) issues.push(src + ' embeds a raster image');
      const size = IMAGE_SIZES[src];
      if (!size || Number(svg.getAttribute('width')) !== size[0] || Number(svg.getAttribute('height')) !== size[1]) issues.push(src + ' size attrs do not match IMAGE_SIZES');
    }
    return {
      entries: Object.keys(diagrams).length,
      referenced: Object.keys(diagrams).filter((src) => sources.has(src)).length,
      issues
    };
  });
  console.log('diagram coverage:', JSON.stringify(diagramCoverage));
  if (diagramCoverage.entries !== 22) throw new Error('expected 22 inline SVG diagrams, got ' + diagramCoverage.entries);
  if (diagramCoverage.referenced !== 22) throw new Error('expected 22 referenced inline SVG diagrams, got ' + diagramCoverage.referenced);
  if (diagramCoverage.issues.length) throw new Error('inline diagram issues: ' + diagramCoverage.issues.join('; '));
  for (const m of quizzes) {
    await page.goto('http://127.0.0.1:8123/#/lesson/' + m.id + '/3');
    await page.waitForSelector('.quiz');
    for (const q of m.quiz) {
      await page.locator('.question[data-q="' + q.id + '"] .option[data-index="' + q.answer + '"]').click();
    }
    await page.locator('[data-action="complete"]').click();
    await page.waitForTimeout(80);
  }
  await page.goto('http://127.0.0.1:8123/#/home');
  await page.waitForSelector('.home-hero');
  console.log('top progress', (await page.locator('#topProgress').textContent()).replace(/\s+/g, ' ').trim());
  console.log('hero href', await page.locator('.hero-actions a.btn').first().getAttribute('href'));
  await page.goto('http://127.0.0.1:8123/#/exam');
  await page.waitForSelector('.exam-questions');
  console.log('exam unlocked', await page.locator('.exam-questions').count());
  await browser.close();
})();
