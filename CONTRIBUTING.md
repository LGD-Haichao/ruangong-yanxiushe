# 参与贡献

欢迎修正内容错误、补充解释、改进样式或修复脚本问题。提交前先搜索已有 issue，避免重复；一次 pull request 只处理一个主题。

## 内容修改

1. 知识点以课程课件为准，提交时写明章节、页码或原文，方便核对。
2. 题目要有唯一正确答案。`answer` 使用从 0 开始的选项下标，`explain` 要说明为什么正确、其他选项错在哪里。
3. 引用往年题时标注年份和题号，不要编造来源。没有核实清楚的题目先放进 issue 讨论。
4. 每章小测固定 5 道。若要增加题量，需要同步修改 `data.js` 中的 `COURSE.meta`、首页 `app.js` 的计数与解锁文案、`index.html` 的描述、`EXAM.subtitle` 以及 `tests/complete_all.js` 的断言。
5. 通关类内容沿用现有的 4 步结构。可用块类型有 `lead`、`p`、`outcomes`、`terms`、`compare`、`list`、`callout`、`heading` 和 `figure`。`heading` 用来切分长内容，同一层有两个以上标题时会自动生成本步目录。
6. 结课重点页由 `data.js` 的 `SUMMARY` 驱动。调整课程总结的层级时，同步修改对应章节的 `exam` 文本，并保持 `SUMMARY` 与 `tests/complete_all.js` 的章节数断言一致。
7. 九种标准图以保留 `<text>` 节点的内联 SVG 存在 `diagrams.js` 中，章节讲解和图鉴直接渲染，不再请求图片；对应的 WebP 保留为回退。修改这些图时保留 `__INSTANCE__` 前缀的 ID，避免同一页多个实例冲突。其余章节讲解图用 `figure` 块插入，以无损 WebP 保存在 `assets/img/`，并写清 `caption` 和 `alt`。新增或替换图片后，要把像素尺寸写进 `data.js` 的 `IMAGE_SIZES`；页面会据此输出 `width` 和 `height`，章节讲解图固定使用 `loading="eager"` 和 `fetchpriority="high"`。图示内容以课件为准，配色沿用主蓝和浅蓝；改动图片后要跑一遍 `node tests/crawl.js`。
8. 考研真题按章数据放在 `papers.js`。每道单选题记录 `year`、`no`、`chapters`、`level`、`topic`、`q`、`options`、`answer`、`explain`；综合题记录 `q` 和 `approach`。`level` 用 `master`、`familiar`、`know` 或 `extra`。题号和答案尽量对照原卷与公开答案卷整理；口径有差异时写进 `note`，不要只改答案。

## 样式与脚本

站点用纯 HTML、CSS 和 JavaScript 实现，没有构建步骤。改动时保持以下约定：

- 资源路径使用相对路径，保证 GitHub Pages 子路径下也能访问。
- 渲染数据时继续调用 `esc()`，避免把未转义文本写进 `innerHTML`。
- 页面优先适配桌面浏览器，窄屏只保留基本可用布局。
- 不引入来源不明的图片、字体和第三方脚本。确需引入时，在 `NOTICE.md` 写明许可证。
- 主蓝使用克莱因蓝 `#002fa7`，浅蓝使用 `#ebeef8`，两者定义在 `styles.css` 的 `--blue` 和 `--blue-soft` 变量里；示意图和讲义也按这套颜色维护。
- 动效优先使用 `transform` 和 `opacity`，保留 `prefers-reduced-motion` 支持。页面切换的 View Transition 只用于用户点击导航，程序化跳转保持同步渲染，避免快速连点时读到旧页面。
- Markdown 文档保存为带 BOM 的 UTF-8。本地 `python -m http.server` 返回 `.md` 时不带 charset，缺少 BOM 会让 Edge 按 GBK 解码。

## 测试

先启动本地服务，再执行：

```powershell
npm install
npm test
```

测试使用本机 Chrome，要求 Node.js 18 以上、Python 3 和 Google Chrome。`npm test` 会检查 12 章路由、60 道章节小测、考研真题页的 89 道题与筛选展开、分节目录、课程总结重点面板、图鉴弹窗、章节完成、期末解锁与交卷，以及错题记录。

## 提交

提交信息写清楚改了什么，例如“补充第9章 MDA 练习题”或“修正第12章 CPI 的解释”。涉及题目替换时，在描述中给出原题号和新题来源。

代码贡献按 MIT License 授权。课程内容、往年题和第三方素材不因此改变原有版权归属。
