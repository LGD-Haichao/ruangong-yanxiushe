# 软工研习社

![License](https://img.shields.io/badge/license-MIT-002fa7)
![Chapters](https://img.shields.io/badge/chapters-12-002fa7)
![Quizzes](https://img.shields.io/badge/quizzes-60-c55a11)
![Papers](https://img.shields.io/badge/kaoyan%20papers-89-002fa7)
![Build](https://img.shields.io/badge/build-none-6b7280)

一个用浏览器打开的软件工程复习网站，优先适配本机桌面端。站点按课程章节组织成 12 个主课模块，每章分四步推进，讲解写得更细，配有步骤、例子、图示和课程总结重点；2023、2024 考研真题按章整理，可以逐题对答案；九种常用图集中放在图鉴里，期末模拟在全部章节完成后解锁。进度、错题和模考成绩保存在浏览器本地，运行时不需要后端服务。

**在线访问**：<https://lgd-haichao.github.io/ruangong-yanxiushe/>  
**源码仓库**：<https://github.com/LGD-Haichao/ruangong-yanxiushe>

![软工研习社首页](assets/preview-home.png)

| 第9章 实现技术 | 图鉴 | 结课重点 |
| --- | --- | --- |
| ![第9章](assets/preview-chapter9.png) | ![图鉴](assets/preview-atlas.png) | ![结课重点](assets/preview-summary.png) |

![考研真题按章](assets/preview-papers.png)

## 功能

- 12 章主课，每章包含“这一关、核心、应用、过关”四步，答对全部小测后才能点亮章节。
- 章节讲解补充了阶段活动、概念对比、操作步骤、常见错误和考试提示；章节内共有 22 张图示，其中 13 张为新增的知识地图和讲解图。长步骤自动生成本步目录，每章顶部按课程总结列出掌握、熟悉、了解要求。
- 60 道章节小测，每题都有答案和解释；答错会记入错题列表，可以重试。
- 章节小测和期末模拟中有 38 道题标注了考研或往年期末原卷来源，题干、选项和答案按原题整理。
- 考研真题页收录 2023、2024 年 77 道单项选择题和 12 道综合应用题，按章节、年份、题型和掌握层级筛选；答案默认折叠，支持逐题或全部展开。
- 结课重点页按课程总结列出 12 章的掌握、熟悉、了解层级，以及单选、简答、分析设计的题型分值。
- 图鉴收录用例图、活动图、类图、顺序图、状态图、数据流图、控制流图、工程网络图和甘特图，每张图都有示例、图元表和画图步骤。
- 期末模拟共 15 题，覆盖 12 章主课，当前为单选题速测；交卷后显示分数、错题解析和对应章节。
- 每章包含学习目标、课程总结重点、AI 视角和本章真题速览，画图步骤排序练习帮助记住画图顺序。
- 页面切换、答案展开、判题反馈和图注悬停带过渡动画；系统开启“减少动态效果”时自动关闭动画。
- 九种标准图（用例图、活动图、类图、顺序图、状态图、数据流图、控制流图、工程网络图和甘特图）以保留文字节点的内联 SVG 渲染，章节和图鉴都不再请求这 9 张图片，对应的 WebP 留作脚本未加载时的回退。其余 13 张知识地图和封面使用无损 WebP，图片标签写明原始宽高，章节里以 `loading="eager"` 和 `fetchpriority="high"` 强制加载。
- 进度保存在 `localStorage` 的 `se-study-v1` 键中，侧边栏可以重置。

## 内容

主课覆盖第 1～9、11～13 章，共 12 章；结课重点页按课程总结整理这 12 章的层级和题型。

站点的章节、小测、图鉴、课程总结和期末题库放在 `data.js` 中；考研真题按章数据放在 `papers.js` 中。结课重点页的 12 章与主课一致，考研真题的 `chapters` 字段直接引用这 12 章。

第9章「实现技术」依据 35 页课件整理，内容包括非功能性需求的实现、XML/JSON/YAML、DOM 与 SAX、程序库、组件与框架、数据持久化与 OR Mapping、DSL、MDA 四层模型、PowerDesigner 的 CDM/LDM/PDM 对应关系、重构准则，以及开源软件治理和 SCA。

站点使用 hash 路由，页面资源全部是相对路径，直接打开 `index.html` 或部署在子路径下都能浏览。

## 考研真题

考研真题页按课程总结的章节和掌握层级整理，收录 2023、2024 年 77 道单项选择题和 12 道综合应用题。每道题标出年份、题号、章节、掌握层级、考查点和答案；综合题给出解题要点。页面支持按章节、年份、题型和重点筛选，答案默认折叠，可以逐题展开，也可以全部展开或收起。

2023 年第 10、19、23 题涉及原始图形或选项未能完整识别，未收入页面，答案仍写在页脚；2024 年第 27 题保留并注明缺少原题配图。2016–2017 期末题分散在各章小测中。个别题目在不同教材版本中有口径差异，页面在题目下加注；2024 年第 17 题按健壮边界值定义保留选项 A，并标注公开答案卷给 B。

## 快速开始

需要 Python 3 启动静态服务器，浏览器使用较新的 Chrome 或 Edge。站点没有构建步骤，运行时也没有第三方依赖。

Windows 下双击 [打开网站.bat](打开网站.bat)。脚本会在网站目录启动 `http://127.0.0.1:8123/` 并打开浏览器。

也可以手动启动：

```powershell
python -m http.server 8123 --bind 127.0.0.1
```

然后访问 `http://127.0.0.1:8123/`。直接双击 `index.html` 也能浏览，使用本地服务器时行为更接近部署后的站点。

## 项目结构

```text
index.html                  页面骨架与元信息
styles.css                  全站样式
data.js                     课程、章节、小测、图鉴、课程总结和期末题库
diagrams.js                 九种标准图的内联 SVG 源码
papers.js                   2023、2024 考研真题按章数据
app.js                      hash 路由、渲染、答题、进度和图鉴弹窗
assets/img/                 九种图的回退 WebP、知识地图和封面拼图
assets/                     首页与章节预览截图
assets/docs/                九种图绘制讲义（PDF / Word）
tests/                      Playwright 交互测试
.github/workflows/pages.yml GitHub Pages 部署工作流
LICENSE                     MIT License
NOTICE.md                   课程内容与素材版权说明
CONTRIBUTING.md             贡献指南
```

## 测试

测试用 Playwright 驱动本机 Chrome，覆盖首页渲染、12 章路由、60 道章节小测、考研真题页的 89 道题与筛选展开、分节目录、课程总结重点面板、九种图的内联 SVG 与文字节点、图片格式与宽高、强制加载、结课重点页、排序练习、答题反馈、错题记录、章节完成、图鉴弹窗、期末解锁与交卷。

先启动本地服务，再在另一个终端执行：

```powershell
npm install
npm test
```

需要 Node.js 18 以上、Python 3 和已安装的 Google Chrome。`npm test` 依次运行 `tests/smoke.js`、`tests/crawl.js`、`tests/complete_all.js` 和 `tests/exam_wrong.js`；也可以用 `npm run test:smoke`、`npm run test:crawl`、`npm run test:complete`、`npm run test:exam` 单独运行。

## 部署到 GitHub Pages

本站已经由 GitHub Actions 发布在 <https://lgd-haichao.github.io/ruangong-yanxiushe/>。仓库包含 `.github/workflows/pages.yml`，以后推送到 `main` 或 `master` 会自动重新部署。Fork 或复制仓库后，在 Settings → Pages 把 Source 选为 GitHub Actions 即可发布自己的版本。

工作流只复制运行网站所需的静态文件，测试脚本和依赖配置不会进入发布目录。hash 路由不依赖服务器重写规则，因此部署在 `https://<user>.github.io/<repo>/` 这类子路径下可以正常访问。

## 参与贡献

欢迎提交内容纠错、题目来源补充和交互改进。内容修改需要写明课件出处，题目需要有唯一答案和解释，具体流程见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 版权声明

站点代码和原创界面采用 MIT License。课程知识点、部分表述和练习题的考点整理自大连理工大学软件学院《软件工程》课程课件，往年题来自公开复习资料，版权归原课程团队和命题方。本站与学校及课程团队没有隶属关系。课程内容不随代码按 MIT 授权，完整说明见 [NOTICE.md](NOTICE.md)。

## License

代码采用 [MIT License](LICENSE)。第三方软件、课程内容和图像素材的说明见 [NOTICE.md](NOTICE.md)。
