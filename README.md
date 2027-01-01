# 软工研习社

![License](https://img.shields.io/badge/license-MIT-002fa7)
![Chapters](https://img.shields.io/badge/chapters-12-002fa7)
![Quizzes](https://img.shields.io/badge/quizzes-60-c55a11)
![Build](https://img.shields.io/badge/build-none-6b7280)

一个用浏览器打开的软件工程复习网站，优先适配本机桌面端。站点按课程章节组织成 12 个主课模块，每章分四步推进，讲解写得更细，配有步骤、例子和图示，配合排序练习和过关小测；九种常用图集中放在图鉴里，期末模拟在全部章节完成后解锁。进度、错题和模考成绩保存在浏览器本地，运行时不需要后端服务。

**在线访问**：<https://lgd-haichao.github.io/ruangong-yanxiushe/>  
**源码仓库**：<https://github.com/LGD-Haichao/ruangong-yanxiushe>

![软工研习社首页](assets/preview-home.png)

| 第9章 实现技术 | 图鉴 | 结课重点 |
| --- | --- | --- |
| ![第9章](assets/preview-chapter9.png) | ![图鉴](assets/preview-atlas.png) | ![结课重点](assets/preview-summary.png) |

## 功能

- 12 章主课，每章包含“这一关、核心、应用、过关”四步，答对全部小测后才能点亮章节。
- 章节讲解补充了阶段活动、概念对比、操作步骤、常见错误和考试提示；章节内共有 22 张图示，其中 13 张为新增的知识地图和讲解图。
- 60 道章节小测，每题都有答案和解释；答错会记入错题列表，可以重试。
- 38 道题标注了考研或往年期末原卷来源，题干、选项和答案按原题整理。
- 结课重点页按课程总结列出 12 章的掌握、熟悉、了解层级，以及单选、简答、分析设计的题型分值。
- 图鉴收录用例图、活动图、类图、顺序图、状态图、数据流图、控制流图、工程网络图和甘特图，每张图都有示例、图元表和画图步骤。
- 期末模拟共 15 题，覆盖 12 章主课，当前为单选题速测；交卷后显示分数、错题解析和对应章节。
- 每章包含学习目标、考试重点和 AI 视角，画图步骤排序练习帮助记住画图顺序。
- 进度保存在 `localStorage` 的 `se-study-v1` 键中，侧边栏可以重置。

## 内容

主课覆盖第 1～9、11～13 章，共 12 章；结课重点页按课程总结整理这 12 章的层级和题型。

站点的章节、题目、图鉴、课程总结和期末题库都放在 `data.js` 中，题量和重点可以直接核对。结课重点页的 12 章与主课一致。

第9章「实现技术」依据 35 页课件整理，内容包括非功能性需求的实现、XML/JSON/YAML、DOM 与 SAX、程序库、组件与框架、数据持久化与 OR Mapping、DSL、MDA 四层模型、PowerDesigner 的 CDM/LDM/PDM 对应关系、重构准则，以及开源软件治理和 SCA。

站点使用 hash 路由，页面资源全部是相对路径，直接打开 `index.html` 或部署在子路径下都能浏览。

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
app.js                      hash 路由、渲染、答题、进度和图鉴弹窗
assets/img/                 九种图示例、章节讲解图和封面拼图
assets/                     首页与章节预览截图
assets/docs/                九种图绘制讲义（PDF / Word）
tests/                      Playwright 交互测试
.github/workflows/pages.yml GitHub Pages 部署工作流
LICENSE                     MIT License
NOTICE.md                   课程内容与素材版权说明
CONTRIBUTING.md             贡献指南
```

## 测试

测试用 Playwright 驱动本机 Chrome，覆盖首页渲染、12 章路由、60 道章节小测、结课重点页、排序练习、答题反馈、错题记录、章节完成、图鉴弹窗、期末解锁与交卷。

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
