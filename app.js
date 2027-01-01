(function () {
  'use strict';

  const STORAGE_KEY = 'se-study-v1';
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const main = $('#main');
  const modal = $('#modal');
  const modalDialog = $('#modalDialog');
  const toast = $('#toast');

  const defaultState = {
    completed: {},
    last: null,
    final: null,
    missed: []
  };

  let state = loadState();
  let currentRoute = { name: 'home' };
  let quizRuntime = null;
  let sortRuntime = null;
  let examRuntime = null;
  let atlasFilter = '全部';
  let toastTimer = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...defaultState };
      const parsed = JSON.parse(raw);
      return {
        ...defaultState,
        ...parsed,
        completed: parsed.completed || {},
        missed: Array.isArray(parsed.missed) ? parsed.missed : []
      };
    } catch (e) {
      return { ...defaultState };
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // 本地存储不可用时，网站仍可在当前会话中学习。
    }
  }

  function esc(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function moduleById(id) {
    return MODULES.find((m) => m.id === id);
  }

  function completedCount() {
    return MODULES.filter((m) => state.completed[m.id]).length;
  }

  function allCompleted() {
    return completedCount() === MODULES.length;
  }

  function nextModuleOf(id) {
    const i = MODULES.findIndex((m) => m.id === id);
    return i >= 0 ? MODULES[i + 1] || null : null;
  }

  function firstIncomplete() {
    return MODULES.find((m) => !state.completed[m.id]) || null;
  }

  function continueTarget() {
    if (allCompleted()) return { name: 'exam' };
    if (state.last) {
      const lastModule = moduleById(state.last.id);
      if (lastModule && !state.completed[lastModule.id]) {
        return { name: 'lesson', id: lastModule.id, step: Number(state.last.step) || 0 };
      }
    }
    const next = firstIncomplete();
    return next ? { name: 'lesson', id: next.id, step: 0 } : { name: 'exam' };
  }

  function go(route) {
    let hash = '#/home';
    if (route.name === 'lesson') hash = `#/lesson/${route.id}/${route.step || 0}`;
    if (route.name === 'atlas') hash = '#/atlas';
    if (route.name === 'exam') hash = '#/exam';
    if (route.name === 'summary') hash = '#/summary';
    if (location.hash === hash) {
      renderRoute();
      return;
    }
    location.hash = hash;
  }

  function parseHash() {
    const raw = location.hash.replace(/^#\/?/, '');
    if (!raw || raw === 'home') return { name: 'home' };
    const parts = raw.split('/').filter(Boolean);
    if (parts[0] === 'lesson') {
      const id = parts[1] || '';
      const step = Math.max(0, Math.min(3, Number(parts[2]) || 0));
      return { name: 'lesson', id, step };
    }
    if (parts[0] === 'atlas') return { name: 'atlas' };
    if (parts[0] === 'exam') return { name: 'exam' };
    if (parts[0] === 'summary') return { name: 'summary' };
    return { name: 'home' };
  }

  function renderRoute() {
    const route = parseHash();
    if (route.name === 'lesson') {
      const m = moduleById(route.id);
      if (!m) {
        go({ name: 'home' });
        return;
      }
      if (!quizRuntime || quizRuntime.moduleId !== m.id) {
        quizRuntime = { moduleId: m.id, correct: new Set(), wrong: new Set() };
      }
      if (!sortRuntime || sortRuntime.moduleId !== m.id) {
        sortRuntime = { moduleId: m.id, bank: shuffle([...m.sort]), picked: [] };
      }
      state.last = { id: m.id, step: route.step };
      saveState();
    }
    currentRoute = route;
    closeModal();
    renderChrome(route);
    if (route.name === 'home') renderHome();
    if (route.name === 'lesson') renderLesson(route.id, route.step);
    if (route.name === 'atlas') renderAtlas();
    if (route.name === 'exam') renderExam();
    if (route.name === 'summary') renderSummary();
    window.scrollTo({ top: 0, behavior: 'auto' });
    try { main.focus({ preventScroll: true }); } catch (e) {}
  }

  function renderChrome(route) {
    const done = completedCount();
    const total = MODULES.length;
    const pill = $('#topProgress');
    if (pill) {
      pill.innerHTML = `<span class="progress-dot"></span><span>已学 <strong>${done}</strong> / ${total} 章</span>`;
    }
    const continueBtn = $('#continueBtn');
    if (continueBtn) {
      continueBtn.textContent = allCompleted() ? '进入期末模拟' : '继续学习';
      continueBtn.dataset.action = 'continue';
    }
    renderSidebar(route);
  }

  function renderSidebar(route) {
    const done = completedCount();
    const side = $('#sidebar');
    if (!side) return;
    const activeId = route.name === 'lesson' ? route.id : route.name;
    const items = MODULES.map((m) => {
      const isDone = !!state.completed[m.id];
      const isActive = activeId === m.id;
      return `<a class="nav-item ${isDone ? 'done' : ''} ${isActive ? 'active' : ''}" href="#/lesson/${m.id}/0">
        <span class="nav-num">${m.num}</span>
        <span class="nav-text">${esc(m.title)}</span>
        <span class="nav-dot"></span>
      </a>`;
    }).join('');

    side.innerHTML = `
      <div class="sidebar-inner">
        <p class="side-title">学习路线</p>
        <p class="side-note">12 章主课，每章 4 步。建议按顺序走，图鉴、结课重点和模考随时可用。</p>
        <div class="side-progress">
          <div class="side-progress-row"><span>课程进度</span><strong>${done} / ${MODULES.length}</strong></div>
          <div class="side-bar"><i style="width:${Math.round((done / MODULES.length) * 100)}%"></i></div>
        </div>
        <nav class="side-nav" aria-label="课程章节">
          ${items}
        </nav>
        <div class="nav-sep"></div>
        <nav class="side-nav nav-special" aria-label="补充内容">
          <a class="nav-item ${activeId === 'summary' ? 'active' : ''}" href="#/summary">
            <span class="nav-num">重</span><span class="nav-text">结课重点</span><span class="nav-dot"></span>
          </a>
          <a class="nav-item ${activeId === 'atlas' ? 'active' : ''}" href="#/atlas">
            <span class="nav-num">图</span><span class="nav-text">图鉴与画图</span><span class="nav-dot"></span>
          </a>
          <a class="nav-item ${activeId === 'exam' ? 'active' : ''} ${allCompleted() ? '' : 'locked'}" href="#/exam">
            <span class="nav-num">考</span><span class="nav-text">期末模拟</span><span class="nav-dot"></span>
          </a>
        </nav>
        <div class="side-foot">
          <span>错题 ${state.missed.length} 道</span>
          <span class="side-links"><a href="LICENSE" target="_blank" rel="noopener">MIT</a><button class="link-btn" type="button" data-action="reset">重置进度</button></span>
        </div>
      </div>`;
  }

  function renderHome() {
    const done = completedCount();
    const percent = Math.round((done / MODULES.length) * 100);
    const target = continueTarget();
    const next = target.name === 'lesson' ? moduleById(target.id) : firstIncomplete();
    const heroHref = target.name === 'exam'
      ? '#/exam'
      : `#/lesson/${target.id}/${target.step || 0}`;

    const phaseHtml = PHASES.map((p, i) => {
      const names = p.ids.map((id) => moduleById(id)?.title).filter(Boolean).join(' · ');
      return `<div class="path-item">
        <span class="path-num">0${i + 1}</span>
        <span class="path-name">${esc(p.name)}</span>
        <span class="path-note">${esc(p.note)}：${esc(names)}</span>
      </div>`;
    }).join('');

    const cards = MODULES.map((m) => {
      const isDone = !!state.completed[m.id];
      const isNext = next && next.id === m.id;
      const status = isDone ? '已完成' : isNext ? '下一章' : '待学习';
      return `<a class="module-card ${isDone ? 'done' : ''}" href="#/lesson/${m.id}/0"
        style="--accent:${m.accent};--accent-soft:${m.tint}">
        <div class="module-top">
          <span class="module-num">${m.num}</span>
          <span class="module-status">${status}</span>
        </div>
        <h3>${esc(m.title)}</h3>
        <p>${esc(m.kicker)}</p>
        <div class="module-foot">
          <span>${m.chapter} · ${m.minutes} 分钟</span>
          <span class="mini-progress"><i style="width:${isDone ? 100 : 0}%"></i></span>
          <span class="arrow">↗</span>
        </div>
      </a>`;
    }).join('');

    main.innerHTML = `<div class="view">
      <section class="home-hero">
        <div class="hero-copy">
          <div class="eyebrow">软件工程 · 从需求到交付</div>
          <h1 class="hero-title"><span class="line">把整门软件工程，</span><span class="line">学成<em>一条线</em>。</span></h1>
            <p class="hero-sub">从软件危机到项目交付，12 章按“这一关 → 核心 → 应用 → 过关”推进。每章讲解更细，配有步骤、例子和图示，并标出 AI 时代的用法和考试提示；九种常用图单独放进图鉴，随时查、随时画。</p>
          <div class="hero-actions">
            <a class="btn btn-primary" href="${heroHref}">${allCompleted() ? '进入期末模拟' : '继续学习'} <span aria-hidden="true">→</span></a>
            <button class="btn btn-ghost" type="button" data-scroll-target="modules">看课程地图</button>
          </div>
          <div class="hero-meta">
            <span class="meta-chip"><strong>12</strong> 章主课</span>
            <span class="meta-chip"><strong>4</strong> 步学习法</span>
            <span class="meta-chip"><strong>60</strong> 道章节小测</span>
            <span class="meta-chip"><strong>15</strong> 道期末模拟</span>
            <a class="meta-chip" href="#/summary"><strong>结课</strong> 重点</a>
            <a class="meta-chip" href="LICENSE" target="_blank" rel="noopener"><strong>MIT</strong> 开源</a>
          </div>
        </div>
        <div class="hero-visual" aria-hidden="true">
          <div class="hero-stamp">SE<br>STUDY</div>
          <div class="hero-card"><img src="assets/img/cover.png" alt="九种图封面拼图"></div>
          <div class="hero-note"><strong>学习路线</strong>先学会看图，再学会画图，最后用图和模型完成分析与设计。</div>
        </div>
      </section>

      <div class="metrics">
        <div class="metric"><strong>${done}/${MODULES.length}</strong><span>章节完成</span></div>
        <div class="metric"><strong>${percent}%</strong><span>学习进度</span></div>
        <div class="metric"><strong>${state.missed.length}</strong><span>错题待复习</span></div>
        <div class="metric"><strong>${state.final ? `${state.final.score}/${state.final.total}` : '—'}</strong><span>期末模拟成绩</span></div>
      </div>

      <section class="section" id="path">
        <div class="section-head">
          <div><h2 class="section-title">一条主线，五个阶段</h2><p class="section-sub">先看全局，再进入需求与设计，最后用测试和管理收口。</p></div>
        </div>
        <div class="path-strip">${phaseHtml}</div>
      </section>

      <section class="section" id="modules">
        <div class="section-head">
          <div><h2 class="section-title">课程模块</h2><p class="section-sub">每章都有目标、核心概念、案例方法、5 道过关题。当前推荐：${next ? esc(next.title) : '进入期末模拟'}。</p></div>
          <span class="meta-chip"><strong>${done}</strong> / ${MODULES.length} 已点亮</span>
        </div>
        <div class="module-grid">${cards}</div>
      </section>

      <section class="section">
        <div class="home-bottom-grid">
          <div>
            <div class="section-head"><div><h2 class="section-title">怎么学</h2><p class="section-sub">每一关都按固定节奏，别跳步。</p></div></div>
            <div class="learn-steps">
              <div class="learn-step"><span class="num">1</span><h4>先问问题</h4><p>这一章解决什么？学到什么算会？先建立问题意识。</p></div>
              <div class="learn-step"><span class="num">2</span><h4>抓核心概念</h4><p>用关键词和对比表，把零散定义挂到一条逻辑线上。</p></div>
              <div class="learn-step"><span class="num">3</span><h4>用案例过关</h4><p>读方法、看示例，再用 5 道题检查是否能迁移。</p></div>
            </div>
          </div>
          <div class="course-note">
            <h4>课程说明</h4>
            <p>${esc(COURSE.gaps)}<br><br>建议先按章节顺序走完一遍，再用“图鉴”查图元，最后用“期末模拟”做一次诊断。进度只保存在当前浏览器里。</p>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="home-bottom-grid">
          <a class="feature-card" href="#/atlas">
            <h3>图鉴与画图</h3>
            <p>九种常用图的示例、元素表和画图步骤集中放在这里。点开一张图，就能看到“它回答什么问题、每个图元是什么”。</p>
            <img src="assets/img/cover.png" alt="九种图封面拼图">
            <span class="meta-chip">查看图鉴 <strong>→</strong></span>
          </a>
          <div class="feature-card">
            <h3>期末模拟</h3>
            <p>完成 12 章后解锁 15 道模拟题。交卷后会给出分数、错题解析和对应章节。</p>
            <div class="finish-box ${allCompleted() ? '' : 'locked'}">
              <div><h4>${allCompleted() ? '已解锁' : '还没解锁'}</h4><p>${allCompleted() ? '去检验一下这条学习路线。' : `还差 ${MODULES.length - done} 章，继续按路线学习。`}</p></div>
              <div class="finish-actions"><a class="btn ${allCompleted() ? 'btn-orange' : 'btn-ghost'}" href="#/exam">${allCompleted() ? '开始模拟' : '查看'}</a></div>
            </div>
          </div>
        </div>
      </section>
    </div>`;
  }

  function renderLesson(id, step) {
    const m = moduleById(id);
    if (!m) return;
    const s = m.steps[step] || m.steps[0];
    const done = !!state.completed[m.id];
    const tabs = m.steps.map((item, i) => `
      <a class="step-tab ${i === step ? 'active' : ''}" href="#/lesson/${m.id}/${i}">
        <span class="tab-num">${i + 1}</span>${esc(item.label)}
      </a>`).join('');

    let content = renderBlocks(s.blocks || []);
    if (step === 2) content += renderSortGame(m);
    if (step === 3) content += renderQuiz(m);

    const prev = step > 0 ? `<a class="btn btn-ghost" href="#/lesson/${m.id}/${step - 1}">← 上一步</a>` : '<span class="spacer"></span>';
    let next = '';
    if (step < 3) {
      next = `<a class="btn btn-primary" href="#/lesson/${m.id}/${step + 1}">下一步 →</a>`;
    } else if (done) {
      const nextModule = nextModuleOf(m.id);
      next = nextModule
        ? `<a class="btn btn-primary" href="#/lesson/${nextModule.id}/0">下一章：${esc(nextModule.title)} →</a>`
        : `<a class="btn btn-orange" href="#/exam">进入期末模拟 →</a>`;
    }

    main.innerHTML = `<div class="view lesson" style="--accent:${m.accent};--accent-soft:${m.tint}">
      <header class="lesson-head">
        <div class="lesson-topline">
          <div class="lesson-kicker">${m.chapter} · ${esc(m.kicker)}</div>
          <div class="lesson-meta"><span>${m.minutes} 分钟</span><span>4 步</span><span>${done ? '已点亮' : '进行中'}</span></div>
        </div>
        <h1 class="lesson-title">${esc(m.title)}</h1>
        <p class="lesson-sub">${esc(m.kicker)}</p>
        <p class="lesson-goal"><strong>学习目标：</strong>${esc(m.goal)}</p>
        <p class="lesson-goal"><strong>考试重点：</strong>${esc(m.exam)} <a class="inline-link" href="#/summary">查看课程总结分级 →</a></p>
      </header>
      <nav class="step-tabs" aria-label="学习步骤">${tabs}</nav>
      <section class="panel">
        <div class="step-head">
          <div class="step-eyebrow">STEP ${step + 1} / 4</div>
          <h2 class="step-title">${esc(s.title)}</h2>
        </div>
        <div class="step-content">${content}</div>
        <div class="step-nav">${prev}${next}</div>
      </section>
    </div>`;
  }

  function renderBlocks(blocks) {
    return blocks.map((b) => {
      if (b.type === 'lead') return `<p class="lead">${esc(b.text)}</p>`;
      if (b.type === 'p') return `<p>${esc(b.text)}</p>`;
      if (b.type === 'outcomes') {
        return `<div class="outcomes"><h3>${esc(b.title)}</h3><ul class="outcome-list">${b.items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
      }
      if (b.type === 'terms') {
        return `<div class="terms"><h3>${esc(b.title)}</h3><div class="term-grid">${b.items.map((t) => `<div class="term-card"><span class="term-name">${esc(t.term)}</span><p class="term-def">${esc(t.def)}</p></div>`).join('')}</div></div>`;
      }
      if (b.type === 'compare') {
        return `<div class="compare-wrap"><h3>${esc(b.title)}</h3><table class="compare"><thead><tr>${b.headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${b.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
      }
      if (b.type === 'list') {
        const tag = b.ordered ? 'ol' : 'ul';
        const cls = b.ordered ? 'step-list' : 'bullet-list';
        return `<div class="list-block"><h3>${esc(b.title || '')}</h3><${tag} class="${cls}">${b.items.map((x) => `<li>${esc(x)}</li>`).join('')}</${tag}></div>`;
      }
      if (b.type === 'callout') {
        const labels = { tip: '提示', ai: 'AI 视角', exam: '考试提示', warn: '注意' };
        return `<div class="callout ${esc(b.tone || 'tip')}"><div class="callout-label">${labels[b.tone] || '提示'}</div><div><p>${esc(b.text)}</p></div></div>`;
      }
      if (b.type === 'figure') {
        return `<figure class="figure-card"><img src="${esc(b.src)}" alt="${esc(b.alt || b.caption || '')}" loading="eager" data-action="zoom" data-caption="${esc(b.caption || '')}" /><figcaption class="figure-caption"><span>${esc(b.caption || '')}</span><span class="zoom-hint">点击放大</span></figcaption></figure>`;
      }
      return '';
    }).join('');
  }

  function shuffle(list) {
    const arr = [...list];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    if (arr.every((x, i) => x === list[i])) arr.reverse();
    return arr;
  }

  function renderSortGame(m) {
    if (!sortRuntime || sortRuntime.moduleId !== m.id) {
      sortRuntime = { moduleId: m.id, bank: shuffle([...m.sort]), picked: [] };
    }
    const banks = sortRuntime.bank.map((item, i) => `<button class="sort-chip ${sortRuntime.picked.includes(item) ? 'used' : ''}" type="button" data-sort-index="${i}" ${sortRuntime.picked.includes(item) ? 'disabled' : ''}>${esc(item)}</button>`).join('');
    const slots = sortRuntime.picked.map((item, i) => `<span class="sort-slot"><b>${i + 1}</b>${esc(item)}</span>`).join('');
    const ok = sortRuntime.picked.length === m.sort.length;
    return `<div class="sort-game" data-sort-game>
      <div class="sort-head"><h3>画图步骤排序</h3><span>按正确顺序点击下面的步骤</span></div>
      <div class="sort-bank">${banks}</div>
      <div class="sort-slots">${slots || '<span class="muted" style="font-size:11.5px;padding:4px 6px">从上面的步骤开始点击</span>'}</div>
      <div class="sort-feedback ${ok ? 'ok' : ''}">${ok ? '顺序正确。记住这条画图路径。' : '选对了才会进入下一步。'}</div>
      <div style="margin-top:8px"><button class="btn btn-ghost btn-small" type="button" data-action="sort-reset">重新打乱</button></div>
    </div>`;
  }

  function renderQuiz(m) {
    if (!quizRuntime || quizRuntime.moduleId !== m.id) {
      quizRuntime = { moduleId: m.id, correct: new Set(), wrong: new Set() };
    }
    const qs = m.steps[3].quiz;
    const correct = quizRuntime.correct.size;
    const questions = qs.map((q) => {
      const options = q.options.map((o, i) => `<button class="option" type="button" data-question="${esc(q.id)}" data-index="${i}"><span class="letter">${String.fromCharCode(65 + i)}</span><span>${esc(o)}</span></button>`).join('');
      const code = q.code ? `<pre class="question-code">${esc(q.code)}</pre>` : '';
      return `<div class="question" data-q="${esc(q.id)}">
        <p class="question-title">${esc(q.q)}${q.source ? ` <span class="source-tag">${esc(q.source)}</span>` : ''}</p>
        ${code}
        <div class="options">${options}</div>
        <div class="explain">${esc(q.explain)}</div>
      </div>`;
    }).join('');
    return `<div class="quiz">
      <div class="quiz-head"><h3>过关小测</h3><div class="quiz-progress">答对 <strong>${correct}</strong> / ${qs.length}</div></div>
      <div class="quiz-questions">${questions}</div>
      <div id="finishBox">${finishBoxHtml(m)}</div>
    </div>`;
  }

  function finishBoxHtml(m) {
    const qs = m.steps[3].quiz;
    const correct = quizRuntime ? quizRuntime.correct.size : 0;
    const done = !!state.completed[m.id];
    const nextModule = nextModuleOf(m.id);
    if (done) {
      return `<div class="finish-box">
        <div><h4>本章已点亮 ✓</h4><p>可以继续下一章，也可以留在本页复习。</p></div>
        <div class="finish-actions">${nextModule ? `<a class="btn btn-primary" href="#/lesson/${nextModule.id}/0">下一章：${esc(nextModule.title)} →</a>` : `<a class="btn btn-orange" href="#/exam">进入期末模拟 →</a>`}</div>
      </div>`;
    }
    if (correct === qs.length) {
      return `<div class="finish-box">
        <div><h4>全部答对，可以点亮本章</h4><p>把这一章的标题加到你的学习路线里。</p></div>
        <div class="finish-actions"><button class="btn btn-orange" type="button" data-action="complete" data-module="${m.id}">完成本章 ✓</button></div>
      </div>`;
    }
    return `<div class="finish-box locked">
      <div><h4>还差 ${qs.length - correct} 题</h4><p>答对全部小测后，才能点亮这一章。答错可以重试。</p></div>
      <div class="finish-actions"><span class="meta-chip">进度 ${correct}/${qs.length}</span></div>
    </div>`;
  }

  function renderAtlas() {
    const groups = ['全部', ...Array.from(new Set(ATLAS.map((d) => d.group)))];
    const filters = groups.map((g) => `<button class="filter ${g === atlasFilter ? 'active' : ''}" type="button" data-filter="${esc(g)}">${esc(g)}</button>`).join('');
    const cards = ATLAS.filter((d) => atlasFilter === '全部' || d.group === atlasFilter).map((d) => `
      <button class="atlas-card" type="button" data-action="open-atlas" data-id="${d.id}">
        <span class="atlas-thumb"><img src="${esc(d.image)}" alt="${esc(d.title)}示例" loading="lazy"><span class="atlas-group">${esc(d.group)}</span></span>
        <span class="atlas-card-body"><span class="atlas-title">${esc(d.title)}</span><span class="atlas-purpose">${esc(d.purpose)}</span><span class="atlas-card-foot"><span>${esc(d.chapter)}</span><span>看图元 →</span></span></span>
      </button>`).join('');
    main.innerHTML = `<div class="view atlas-page">
      <div class="section-head">
        <div><div class="eyebrow">图鉴</div><h1 class="section-title">九种图，一页查</h1><p class="atlas-intro">图不是孤立的画法。每一张图都对应课程里的一个建模问题：用例看范围，活动看流程，类看结构，顺序看交互，状态看生命周期，数据流看数据，控制流看路径，网络图和甘特图看计划。点开任意一张图，可以看示例、元素表和画图步骤。</p></div>
      </div>
      <div class="filters">${filters}</div>
      <div class="atlas-grid">${cards}</div>
      <div class="atlas-doc">
        <div><h4>配套图文讲义</h4><p>九种图的完整元素表、示例图和画图步骤，已经整理成一册 PDF，可以打印或离线看。</p></div>
        <div class="finish-actions"><a class="btn btn-ghost btn-small" href="assets/docs/九种图绘制教程.pdf" target="_blank" rel="noopener">打开 PDF</a><a class="btn btn-ghost btn-small" href="assets/docs/九种图绘制教程.docx" download>下载 Word</a></div>
      </div>
    </div>`;
  }

  function renderSummary() {
    const levelById = Object.fromEntries(SUMMARY.levels.map((level) => [level.key, level]));
    const levelLabel = (level) => level.mark ? `${level.name} ${level.mark}` : level.name;
    const levelCards = SUMMARY.levels.map((level) => `<div class="summary-level-card summary-${level.key}">
      <div class="summary-level-head"><span class="summary-mark">${esc(level.mark || '—')}</span><h3>${esc(level.name)}</h3></div>
      <p>${esc(level.desc)}</p>
    </div>`).join('');
    const examRows = SUMMARY.examTypes.map((item) => `<tr>
      <td><strong>${esc(item.type)}</strong></td>
      <td>${esc(item.count)}</td>
      <td>${esc(item.score)}</td>
      <td>${esc(item.note)}</td>
    </tr>`).join('');
    const cards = SUMMARY.chapters.map((chapter) => {
      const m = moduleById(chapter.id);
      const accent = m.accent;
      const tint = m.tint;
      const groups = chapter.groups.map((group) => {
        const level = levelById[group.level];
        const content = group.topics.length
          ? `<ul>${group.topics.map((topic) => `<li>${esc(topic)}</li>`).join('')}</ul>`
          : '<span class="summary-empty">—</span>';
        return `<div class="summary-group summary-${group.level}">
          <span class="summary-level-label">${esc(levelLabel(level))}</span>
          ${content}
        </div>`;
      }).join('');
      const chapterLabel = m.chapter;
      const go = `<a class="summary-go" href="#/lesson/${m.id}/0">去学习 →</a>`;
      return `<article class="summary-card" style="--accent:${accent};--accent-soft:${tint}">
        <div class="summary-card-head">
          <span class="summary-num">${chapter.num}</span>
          <div class="summary-card-title"><span>${esc(chapterLabel)}</span><h3>${esc(chapter.title)}</h3></div>
          ${go}
        </div>
        <div class="summary-groups">${groups}</div>
      </article>`;
    }).join('');
    main.innerHTML = `<div class="view summary-page">
      <div class="section-head">
        <div>
          <div class="eyebrow">课程总结</div>
          <h1 class="section-title">结课重点</h1>
          <p class="summary-intro">${esc(SUMMARY.intro)}</p>
        </div>
      </div>
      <div class="summary-levels">${levelCards}</div>
      <div class="compare-wrap summary-exam">
        <h3>考试题型与分值</h3>
        <table class="compare">
          <thead><tr><th>题型</th><th>题量</th><th>分值</th><th>答题提示</th></tr></thead>
          <tbody>${examRows}</tbody>
        </table>
        <p class="summary-footnote">${esc(SUMMARY.examNote)}</p>
      </div>
      <div class="section-head summary-chapter-head">
        <div>
          <div class="eyebrow">分章重点</div>
          <h2 class="section-title">从掌握到了解</h2>
          <p class="section-sub">${esc(SUMMARY.note)}</p>
        </div>
      </div>
      <div class="summary-grid">${cards}</div>
      <p class="summary-footnote">课程总结的原则是以上课所讲内容（课件）为主。这份页面整理重点层级和题型，不替代课件与图鉴。</p>
    </div>`;
  }

  function renderExam() {
    if (!allCompleted()) {
      const left = MODULES.length - completedCount();
      main.innerHTML = `<div class="view">
        <div class="eyebrow">期末模拟</div>
        <div class="exam-lock">
          <h2>先把 12 章走完</h2>
          <p>期末模拟覆盖整门课。还差 ${left} 章，按学习路线继续，全部点亮后这里会自动解锁。</p>
          <div class="hero-actions"><button class="btn btn-primary" type="button" data-action="continue">继续学习 →</button><a class="btn btn-ghost" href="#/home">回到首页</a><a class="btn btn-ghost" href="#/summary">查看结课重点 →</a></div>
        </div>
      </div>`;
      return;
    }
    if (!examRuntime) {
      examRuntime = { answers: {}, submitted: false, score: null };
    }
    if (examRuntime.submitted) {
      renderExamResult();
      return;
    }
    const answered = Object.keys(examRuntime.answers).length;
    const questions = EXAM.questions.map((q, qi) => {
      const options = q.options.map((o, oi) => `<button class="option exam-option ${examRuntime.answers[q.id] === oi ? 'selected' : ''}" type="button" data-exam-q="${q.id}" data-exam-i="${oi}"><span class="letter">${String.fromCharCode(65 + oi)}</span><span>${esc(o)}</span></button>`).join('');
      return `<div class="question" data-exam-question="${q.id}">
        <p class="question-title">${qi + 1}. ${esc(q.q)} <span class="muted">（${esc(q.chapter)}）</span>${q.source ? ` <span class="source-tag">${esc(q.source)}</span>` : ''}</p>
        <div class="options">${options}</div>
      </div>`;
    }).join('');
    main.innerHTML = `<div class="view">
      <div class="exam-head">
        <div class="eyebrow">期末模拟 · 第 1 次</div>
        <h2>${esc(EXAM.title)}</h2>
        <p>${esc(EXAM.subtitle)} 共 ${EXAM.questions.length} 题，及格 ${EXAM.pass} 题。</p>
        <p class="exam-format-note">课程总结的正式笔试题型是：单选 20×2=40 分，简答 3～5 题约 20 分，分析设计约 3 题 40 分。这里先做单选题；题型说明和分章重点见 <a href="#/summary">结课重点</a>。</p>
        ${state.final ? `<p style="margin-top:8px;color:var(--muted);font-size:12px">上次成绩：${state.final.score}/${state.final.total}</p>` : ''}
      </div>
      <div class="exam-progress">已作答 <strong>${answered}</strong> / ${EXAM.questions.length}</div>
      <div class="exam-questions">${questions}</div>
      <div class="exam-actions">
        <span class="muted" style="font-size:11.5px">答案只在交卷后显示。</span>
        <button class="btn btn-primary" type="button" data-action="submit-exam" ${answered === EXAM.questions.length ? '' : 'disabled'}>交卷并查看结果</button>
      </div>
    </div>`;
  }

  function renderExamResult() {
    const score = examRuntime.score || 0;
    const total = EXAM.questions.length;
    const pct = Math.round((score / total) * 100);
    const passed = score >= EXAM.pass;
    const wrong = EXAM.questions.filter((q) => examRuntime.answers[q.id] !== q.answer);
    const review = wrong.length
      ? `<div class="review"><h3>错题回看</h3>${wrong.map((q) => {
          const chosen = examRuntime.answers[q.id];
          const chosenText = chosen === undefined ? '未作答' : q.options[chosen];
          return `<div class="review-item"><h4>${esc(q.q)}${q.source ? ` <span class="source-tag">${esc(q.source)}</span>` : ''}</h4><p class="wrong-line">你的答案：${esc(chosenText)}</p><p class="answer-line">正确答案：${esc(q.options[q.answer])}</p><p>${esc(q.explain)}</p></div>`;
        }).join('')}</div>`
      : `<div class="review"><h3>满贯</h3><p class="muted">全部答对。你可以回到任意章节复习，或者再挑战一次。</p></div>`;
    main.innerHTML = `<div class="view">
      <div class="exam-result">
        <div class="score-ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="track" cx="60" cy="60" r="50"></circle><circle class="value" cx="60" cy="60" r="50" stroke-dasharray="314" stroke-dashoffset="${314 - (314 * score / total)}"></circle></svg><div class="score-center"><strong>${score}</strong><span>/ ${total} 题</span></div></div>
        <h2 class="${passed ? 'pass' : 'fail'}">${passed ? '通过' : '还差一点'}</h2>
        <p>${passed ? '你把这条主线走通了。接下来可以回到章节查漏补缺，或者挑战更高正确率。' : `及格线是 ${EXAM.pass} 题。建议回看错题对应章节，再重新交卷。`}</p>
        <div class="hero-actions" style="justify-content:center;margin-top:16px"><button class="btn btn-primary" type="button" data-action="retake-exam">再考一次</button><a class="btn btn-ghost" href="#/home">回到首页</a></div>
        ${review}
      </div>
    </div>`;
  }

  function openModal(html) {
    modalDialog.innerHTML = html;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    modalDialog.innerHTML = '';
    document.body.style.overflow = '';
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }

  function openImage(src, caption) {
    openModal(`<button class="modal-close" type="button" data-action="close-modal" aria-label="关闭">×</button><img class="modal-image" src="${esc(src)}" alt="${esc(caption || '图示')}"><p class="modal-title" style="font-size:20px">${esc(caption || '放大查看')}</p><p class="modal-sub">按 Esc 或点击空白处关闭。</p>`);
  }

  function chapterIdForLabel(label) {
    const map = { '第3章': 'ch3', '第5章': 'ch5', '第7章': 'ch7', '第11章': 'ch11', '第12章': 'ch12' };
    return map[label] || null;
  }

  function openAtlasDialog(id) {
    const d = ATLAS.find((x) => x.id === id);
    if (!d) return;
    const chapterId = chapterIdForLabel(d.chapter);
    const rows = d.elements.map((r) => `<tr><td><strong>${esc(r[0])}</strong></td><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('');
    openModal(`<button class="modal-close" type="button" data-action="close-modal" aria-label="关闭">×</button>
      <img class="modal-image" src="${esc(d.image)}" alt="${esc(d.title)}示例">
      <p class="modal-title">${esc(d.title)}</p>
      <p class="modal-sub">${esc(d.purpose)} · ${esc(d.chapter)}</p>
      <div class="modal-section"><h3>图元表</h3><table class="modal-table"><thead><tr><th>图元</th><th>画法</th><th>含义 / 注意</th></tr></thead><tbody>${rows}</tbody></table></div>
      <div class="modal-section"><h3>画图步骤</h3><div class="modal-steps">${d.steps.map((s, i) => `<span class="modal-step">${i + 1}. ${esc(s)}</span>`).join('')}</div></div>
      ${chapterId ? `<div class="modal-section"><a class="btn btn-ghost btn-small" href="#/lesson/${chapterId}/0">去对应章节学习 →</a></div>` : ''}
    `);
  }

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
  }

  function markMissed(id) {
    if (!id || state.missed.includes(id)) return;
    state.missed.push(id);
    saveState();
    renderChrome(currentRoute);
  }

  function handleQuizClick(btn) {
    const qid = btn.dataset.question;
    const index = Number(btn.dataset.index);
    const m = currentRoute.name === 'lesson' ? moduleById(currentRoute.id) : null;
    if (!m || !quizRuntime) return;
    const q = m.steps[3].quiz.find((x) => x.id === qid);
    if (!q) return;
    if (quizRuntime.correct.has(qid)) return;
    const questionEl = btn.closest('.question');
    const optionEls = $$('.option', questionEl);
    const explain = $('.explain', questionEl);
    if (index === q.answer) {
      quizRuntime.correct.add(qid);
      quizRuntime.wrong.delete(qid);
      optionEls.forEach((el, i) => {
        el.disabled = true;
        if (i === q.answer) el.classList.add('correct');
      });
      explain.classList.add('show');
    } else {
      quizRuntime.wrong.add(qid);
      btn.classList.add('wrong');
      markMissed(qid);
      explain.classList.add('show');
    }
    const quiz = $('.quiz');
    const progress = $('.quiz-progress');
    if (progress) progress.innerHTML = `答对 <strong>${quizRuntime.correct.size}</strong> / ${m.steps[3].quiz.length}`;
    const finish = $('#finishBox');
    if (finish) finish.innerHTML = finishBoxHtml(m);
  }

  function handleSortClick(btn) {
    const m = currentRoute.name === 'lesson' ? moduleById(currentRoute.id) : null;
    if (!m || !sortRuntime) return;
    const index = Number(btn.dataset.sortIndex);
    const item = sortRuntime.bank[index];
    const expected = m.sort[sortRuntime.picked.length];
    const feedback = $('.sort-feedback');
    if (item === expected) {
      sortRuntime.picked.push(item);
      btn.classList.add('used');
      btn.disabled = true;
      const slots = $('.sort-slots');
      if (slots) {
        slots.innerHTML = sortRuntime.picked.map((x, i) => `<span class="sort-slot"><b>${i + 1}</b>${esc(x)}</span>`).join('');
      }
      if (feedback) {
        const done = sortRuntime.picked.length === m.sort.length;
        feedback.className = 'sort-feedback' + (done ? ' ok' : '');
        feedback.textContent = done ? '顺序正确。记住这条画图路径。' : '选对了才会进入下一步。';
      }
    } else {
      btn.classList.add('wrong');
      if (feedback) {
        feedback.className = 'sort-feedback';
        feedback.textContent = `这一步不该现在做，先找“${expected}”。`;
      }
      setTimeout(() => btn.classList.remove('wrong'), 360);
    }
  }

  function handleExamClick(btn) {
    if (!examRuntime || examRuntime.submitted) return;
    const qid = btn.dataset.examQ;
    const i = Number(btn.dataset.examI);
    examRuntime.answers[qid] = i;
    const group = btn.closest('.options');
    $$('.option', group).forEach((el) => el.classList.toggle('selected', el === btn));
    const answered = Object.keys(examRuntime.answers).length;
    const progress = $('.exam-progress');
    if (progress) progress.innerHTML = `已作答 <strong>${answered}</strong> / ${EXAM.questions.length}`;
    const submit = $('[data-action="submit-exam"]');
    if (submit) submit.disabled = answered !== EXAM.questions.length;
  }

  function handleSubmitExam() {
    if (!examRuntime) return;
    if (Object.keys(examRuntime.answers).length !== EXAM.questions.length) return;
    let score = 0;
    EXAM.questions.forEach((q) => {
      if (examRuntime.answers[q.id] === q.answer) score += 1;
      else markMissed(q.id);
    });
    examRuntime.score = score;
    examRuntime.submitted = true;
    state.final = { score, total: EXAM.questions.length, date: new Date().toISOString() };
    saveState();
    renderChrome(currentRoute);
    renderExamResult();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function resetProgress() {
    if (!window.confirm('确定要清空所有学习进度、错题和模考成绩吗？')) return;
    state = { ...defaultState, completed: {}, missed: [] };
    quizRuntime = null;
    sortRuntime = null;
    examRuntime = null;
    saveState();
    showToast('学习进度已重置');
    go({ name: 'home' });
  }

  document.addEventListener('click', (e) => {
    const target = e.target.closest('[data-action], [data-scroll-target], [data-filter], [data-sort-index], .option');
    if (!target) return;

    if (target.matches('[data-sort-index]')) {
      e.preventDefault();
      handleSortClick(target);
      return;
    }
    if (target.matches('.option')) {
      if (target.classList.contains('exam-option')) {
        e.preventDefault();
        handleExamClick(target);
      } else if (target.dataset.question) {
        e.preventDefault();
        handleQuizClick(target);
      }
      return;
    }
    if (target.dataset.filter) {
      atlasFilter = target.dataset.filter;
      renderAtlas();
      return;
    }
    if (target.dataset.scrollTarget) {
      const el = document.getElementById(target.dataset.scrollTarget);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    const action = target.dataset.action;
    if (!action) return;

    if (action === 'continue') {
      e.preventDefault();
      go(continueTarget());
    } else if (action === 'reset') {
      e.preventDefault();
      resetProgress();
    } else if (action === 'zoom') {
      e.preventDefault();
      openImage(target.dataset.src || target.getAttribute('src'), target.dataset.caption || '');
    } else if (action === 'open-atlas') {
      e.preventDefault();
      openAtlasDialog(target.dataset.id);
    } else if (action === 'close-modal') {
      e.preventDefault();
      if (target.getAttribute('href')) {
        closeModal();
      } else {
        closeModal();
      }
    } else if (action === 'complete') {
      e.preventDefault();
      const m = moduleById(target.dataset.module);
      if (!m || !quizRuntime) return;
      if (quizRuntime.correct.size !== m.steps[3].quiz.length) return;
      state.completed[m.id] = true;
      saveState();
      showToast(`第 ${m.num} 章已点亮`);
      renderChrome(currentRoute);
      renderLesson(m.id, 3);
    } else if (action === 'sort-reset') {
      e.preventDefault();
      const m = currentRoute.name === 'lesson' ? moduleById(currentRoute.id) : null;
      if (m) {
        sortRuntime = { moduleId: m.id, bank: shuffle([...m.sort]), picked: [] };
        renderLesson(m.id, currentRoute.step);
      }
    } else if (action === 'submit-exam') {
      e.preventDefault();
      handleSubmitExam();
    } else if (action === 'retake-exam') {
      e.preventDefault();
      examRuntime = { answers: {}, submitted: false, score: null };
      renderExam();
    }
  });

  document.addEventListener('click', (e) => {
    if (e.target === modal || e.target.classList.contains('modal-backdrop')) closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });

  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#/exam"], a[href^="#/atlas"], a[href^="#/summary"]');
    if (link) closeModal();
  });

  window.addEventListener('hashchange', renderRoute);

  if (!location.hash || location.hash === '#') {
    location.replace('#/home');
  } else {
    renderRoute();
  }
})();
