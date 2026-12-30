<div align="center">
  <img src="docs/screenshots/logo.svg" alt="MD Studio Logo" width="88" height="88" />
  <h1>MD Studio</h1>
  <p><strong>免费开源的 Markdown 文档转换与排版工具</strong></p>
  <p>只需一个 HTML 文件，即可将 Markdown 和 AI 生成的回答转换为精美的 HTML、PDF 和可编辑的 Word 文档。</p>
  <p><em>你的文档，留在你的设备。</em></p>

  <p>
    <a href="https://github.com/yanhuangmiao/MD-Studio/releases/tag/v0.3.4-beta"><img src="https://img.shields.io/badge/版本-v0.3.4 Beta-2563eb" alt="版本" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/开源协议-GPL--3.0--only-green" alt="许可证 GPL-3.0-only" /></a>
    <a href="https://github.com/yanhuangmiao/MD-Studio/releases/tag/v0.3.4-beta"><img src="https://img.shields.io/badge/大小-约_7.7_MB-orange" alt="文件大小约 7.7 MB（7.38 MiB）" /></a>
  </p>

  <p>
    <a href="https://github.com/yanhuangmiao/MD-Studio/releases/download/v0.3.4-beta/MD-Studio-v0.3.4-Offline.html"><strong>【下载单文件离线版 HTML】</strong></a>
    &nbsp;|&nbsp;
    <a href="https://github.com/yanhuangmiao/MD-Studio/releases/download/v0.3.4-beta/MD-Studio-v0.3.4-Windows.exe">Windows 版</a>
    &nbsp;|&nbsp;
    <a href="https://github.com/yanhuangmiao/MD-Studio/releases/download/v0.3.4-beta/MD-Studio-v0.3.4-Android-debug.apk">Android 测试版</a>
    &nbsp;|&nbsp;
    <a href="https://github.com/yanhuangmiao/MD-Studio/releases/tag/v0.3.4-beta">查看所有发行版本</a>
    &nbsp;|&nbsp;
    <a href="docs/使用教程.md">使用教程</a>
    &nbsp;|&nbsp;
    <a href="https://github.com/yanhuangmiao/MD-Studio/issues">问题反馈</a>
  </p>
</div>

---

## 这是什么？

AI 聊天工具给出的 Markdown 回答，直接粘贴到 Word、网页或打印时，常常遇到公式变成源码、表格错位、代码块格式丢失、Mermaid 图表不显示等问题。

**MD Studio Offline（单文件离线版）** 把完整的 Markdown 编辑器、实时预览、数学公式引擎、流程图引擎、12 套排版模板和文档导出器打包进**一个约 7.7 MB（7.38 MiB） 的 `.html` 文件**：

- **免费开源**：基于 GPL-3.0-only 开源，无内购、无会员功能锁。
- **无需安装**：不需要 Python、Node.js、Pandoc，也不需要启动任何本地服务器。
- **无需注册**：下载后用现代浏览器打开即可使用。
- **无需联网**：数学字体、Mermaid 引擎、代码高亮和样式全部内嵌在文件里。
- **本地处理**：你的 Markdown 内容在浏览器本地解析和转换，不上传到开发者服务器，也不需要任何 AI API Key。

> 下载的只是一个 `.html` 文件，不是安装程序。你可以用文本编辑器查看它的内容，也可以参考本文末尾的构建说明从源代码自行编译。

> **v0.3.4 Beta 同时提供 Windows 与 Android 测试包**：Windows 单文件 EXE、便携 ZIP 和 Android Debug APK 均可在同一 Release 的 Assets 中下载。它们仍属于 Beta 预发布版本，使用前请先备份重要文档；对应源码与构建脚本随 Release 的对应源码包提供。

![MD Studio 主界面](docs/screenshots/01-软件主界面.png)

---

## 三步快速开始

1. **下载并打开**：从上方下载链接保存 `MD-Studio-v0.3.4-Offline.html`，推荐使用 **Microsoft Edge** 或 **Google Chrome** 双击打开（Windows 10/11 已自带 Edge）。
2. **粘贴或导入内容**：把 AI 回答或笔记粘贴进左侧编辑器（或点击「打开」选择 `.md`、`.markdown`、`.txt`、含图片的 `.zip` 文件），点击顶部「**智能排版**」自动整理常见格式问题。也可以直接点击「示例」体验内置文档。
3. **选模板并导出**：在右侧或顶部切换喜欢的模板，点击右上角「**导出**」：
   - **HTML 网页**：生成带侧边目录、深浅色切换、搜索和代码复制按钮的独立网页文件。
   - **PDF 文档**：调用浏览器打印功能，在打印机下拉框中选择「**另存为 PDF**」保存。
   - **Word 文档（.docx）**：在浏览器本地生成真实可编辑的 Word 文件，常规数学公式转换为 **Word 原生可编辑公式（OMML）**。

![Markdown 与排版效果对比](docs/screenshots/02-Markdown排版对比.png)

---

## 核心特点

| 特点 | 实际说明 |
|---|---|
| Markdown 与 GFM | 标题、列表、任务清单、引用、表格、脚注、上标下标、高亮、提示框、YAML 元数据 |
| 数学与化学公式 | KaTeX + mhchem；支持 `$...$`、`$$...$$`、`\(...\)`（即 `\(` ... `\)`）、`\[...\]`、矩阵、积分、多行对齐与常见化学方程式 |
| Mermaid 图表 | 支持流程图、思维导图、时序图、甘特图、类图、状态图、饼图、ER 图（`securityLevel: 'strict'`） |
| 排版模板 | 内置 12 套差异化模板（极简白、Notion、GitHub、学术论文、商务报告、中文精美排版等），支持保存个人模板 |
| 智能排版 | 本地规则修复标题缺空格、多余空行、列表缩进、表格格式等，提供修改前后 Diff 预览与一键撤销；默认不改动代码块与公式内容 |
| 手机阅读版导出 | 导出弹窗可选择「打印／正式文档」或「手机阅读」：HTML 响应式重排，PDF 提供 105×190mm 等窄页预设，Word 使用窄页可编辑样式；会记住上次选择（离线版首次默认正式文档） |
| 图片与 Base64 | 支持本地图片上传、剪贴板粘贴图片、ZIP 内相对路径图片；超长 Base64 编码在编辑器中自动折叠为卡片，不撑爆字数统计 |
| 媒体查看器 | 点击公式、Mermaid 图表或图片即可放大查看：鼠标滚轮/按钮缩放、拖动平移、手机双指缩放，保留 SVG/KaTeX 矢量清晰度 |
| 本地保存与草稿 | 自动保存草稿到浏览器本地存储，支持本地历史快照、个人模板、项目 JSON 备份与恢复、离线批量转换打包 ZIP |

---

## 支持导出的格式

| 导出格式 | 离线版是否可用 | 排版保留与说明 |
|---|---|---|
| **HTML 网页（.html）** | 支持（核心） | 单文件独立网页，内嵌 KaTeX 字体、Mermaid 预渲染矢量图、目录、搜索、代码复制、深浅色主题与图片/公式放大查看器。「手机阅读」用途会启用窄屏响应式阅读栏、抽屉目录，以及表格/代码/超宽公式/宽图表的局部横向滚动 |
| **PDF 文档（.pdf）** | 支持（浏览器打印） | 在导出窗口点击打印，选择「另存为 PDF」。文字可搜索复制，公式清晰；请手动取消「页眉和页脚」，按需开启「背景图形」。「手机阅读」用途提供 105×190mm（可选 120×210mm / A5）固定窄页预设，不是响应式页面 |
| **Word 文档（.docx）** | 支持（核心） | 纯前端生成真实 `.docx`（非改后缀 HTML）。标题、段落、表格、超链接可编辑；常规公式转为 OMML，化学/复杂公式自动降级为高清图片并在备注中提示。「手机阅读」用途使用较窄页面、字号与边距，仍是可编辑 DOCX |
| 网站资源包（.zip） | 实验性 | `index.html` + 独立 CSS 副本的静态资源压缩包 |
| TXT / Markdown 原稿 / 美化 Markdown | 实验性 | 纯文本提取或导出原始/整理后的 Markdown 源码 |
| PNG / JPG 长图 | 实验性 | 基于前端截图生成静态长图，不适合跨页长文档精确分页 |
| EPUB / RTF / LaTeX 完整源码 | 离线版不提供 | 需要 Pandoc 引擎，界面中已禁用并注明原因（Windows 桌面完整版支持） |

### 数学公式与化学方程式效果

![数学公式与矩阵效果](docs/screenshots/03-数学公式.png)

- 网页预览和 HTML 导出使用 **KaTeX** 渲染（含 mhchem 化学方程式扩展），公式字体文件以 Base64 内嵌，断网也能正常显示。
- Word 导出优先使用 `@quirekit/math-omml` 将 LaTeX 转为**原生可编辑 OMML**；遇到 mhchem 或复杂宏时，自动渲染为 3 倍分辨率 PNG 插入 Word，并在文档提示中保留原始 LaTeX 供查阅。
- 对 `$20 与 $30` 这类货币金额、行内代码中的 `$...$` 做了专门保护，避免被错误识别为公式。
- 错误公式会保留原始源码并给出红色错误块提示，不会静默丢弃内容。

### Mermaid 流程图与思维导图

![Mermaid 流程图与思维导图](docs/screenshots/04-流程图与思维导图.png)

### 排版模板与深色主题

![多套排版模板](docs/screenshots/05-排版模板.png)

![深色主题界面](docs/screenshots/07-深色主题.png)

### 手机阅读版导出

![手机阅读导出设置](docs/screenshots/11-手机阅读导出设置.png)

![手机阅读版 HTML](docs/screenshots/10-手机阅读版HTML.png)

---

## 本地处理与隐私说明

- 文档解析、公式渲染、Mermaid 绘图和 Word/HTML 生成全部在浏览器内存中完成，**不经过任何云端转换服务器**。
- **默认拦截外部网络图片**：Markdown 中的 `http(s)://` 外链图片默认显示占位提示而不发起网络请求（避免泄露 IP 与访问行为），导出 HTML/Word 同样遵循该规则。只有你在界面中主动开启“允许加载外部网络图片”时才加载。
- **超链接**：只有你主动点击正文中的外部链接时，浏览器才会访问对应网站。
- 草稿、历史记录、个人模板和偏好设置保存在当前浏览器的 `localStorage` 中，不会离开你的电脑。
- 完整说明请参阅 [PRIVACY.md](PRIVACY.md)。

> 关于“断网测试”：发行前验收测试在拦截所有非本地请求的环境中通过 `file://` 打开软件实测，**外部网络请求尝试次数为 0**（可按「开发与构建」中的命令自行运行测试复现）。

---

## 浏览器兼容性

| 环境 | 状态 |
|---|---|
| Chromium 自动化测试浏览器（Playwright） | 已实测：`file://` 直接打开、编辑预览、模板下拉、HTML/DOCX 导出、XSS 防护、9 类 Mermaid、数学公式、打印模拟 |
| Microsoft Edge | 与测试用 Chromium 同为 Chromium 内核；发行前在本机系统 Edge 上通过自动化连接实测打开与核心功能（详见发布报告） |
| Windows Microsoft Word 16（桌面版 Word） | 已实测用 COM 打开导出的 `.docx`，原生公式对象（OMML）可识别，可正常另存为 PDF |
| 手机/平板模拟视口（320×568 至 1024×768） | 已做浏览器尺寸模拟：移动端单栏工作台、预览适应宽度、模板切换与手机阅读版导出 HTML 均已检查（**属于模拟视口测试，不是手机真机测试**） |
| Google Chrome、Firefox、Safari、WPS Office | 尚未逐一实测；Chrome 与 Edge 同为 Chromium 内核。手机浏览器对本地 HTML 的下载支持因机型而异 |

---

## 已知限制

1. **PDF 依赖浏览器打印对话框**：单文件 HTML 没有内置 PDF 引擎，无法跳过系统打印窗口直接写入 PDF；自动页码和自定义纸张支持取决于浏览器打印设置。
2. **Word 复杂公式并非全部可编辑**：mhchem 化学方程式和少数特殊宏目前以高清图片插入，不是可编辑的 Word 公式对象；请在 Word 中按 `Ctrl+A` → `F9` 更新目录域。
3. **草稿存储受浏览器策略影响**：部分浏览器在 `file://` 协议或隐私模式下会限制或清除 `localStorage`，重要文档请及时导出 Markdown 或使用顶部「备份」按钮保存项目 JSON。
4. **文件名保存方式**：在支持 File System Access API 的 Chromium 浏览器中可弹出「另存为」选择目录；其他浏览器会下载到浏览器默认下载文件夹。
5. **超大文档性能**：单文件包含 Mermaid 与全部数学字体（约 7.7 MB（7.38 MiB）），首次解析需数秒；包含数百个复杂公式或大量超大 Base64 图片的超长文档可能出现短暂卡顿。
6. **手机阅读版是导出排版，不是实时预览模式**：选择「手机阅读」只影响导出的 HTML/PDF/Word，不改变编辑器实时预览的模板样式。HTML 会随屏幕宽度重排；PDF 与 Word 仍是固定页面，不会像网页一样动态重排。
7. **手机真机体验尚未逐一验证**：窄屏界面、触摸滚动、系统打印和文件保存已在 Chromium 模拟视口检查，但 Android 真机 WebView、iOS Safari 与各品牌文件管理器尚未完成逐一实测。
8. **Windows 桌面版与 Android 版**：v0.3.4 Beta 已在同一 Release 提供 Windows 单文件/便携版与 Android Debug APK 测试包；它们仍处于 Beta 阶段，部分系统组合与真机场景尚待后续验证，日常优先推荐单文件离线 HTML 版。

---

## 开发者与二次构建

本项目提供生成发行文件所需的完整前端对应源代码、依赖锁定文件（`frontend/package-lock.json`）与构建脚本：

```bash
# 需要 Node.js 20+ 和 npm（无需 Python、无需后端服务即可生成单文件 HTML）
npm --prefix frontend ci
npm --prefix frontend run build:offline
```

构建结果位于 `frontend/dist-offline/MD-Studio-0.3.4-Offline.html`。

详细构建说明、测试命令与目录结构请阅读：[docs/开发与构建.md](docs/开发与构建.md)。

## 意见反馈与贡献

- 使用问题与 Bug 反馈：请提交 [GitHub Issues](https://github.com/yanhuangmiao/MD-Studio/issues)，反馈时请勿上传私人文档或账号密码，可使用「已脱敏的最小复现 Markdown」。
- 代码贡献：欢迎提交 Pull Request，请先阅读 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 未来规划（简要）

- 优先继续打磨 MD Studio Offline 的数学公式兼容性、Word 转换质量与移动端体验。
- 继续验证 Windows 桌面版和 Android 客户端的真机、系统保存与 Office 兼容性，再逐步提高版本稳定度。
- 浏览器扩展程序与在线网站当前为**暂缓**状态，仅保留长期构想。

更新记录见 [CHANGELOG.md](CHANGELOG.md) 与各版本 Release Notes。

## 开源协议

本项目本体基于 **[GNU General Public License v3.0（仅 GPL-3.0-only）](LICENSE)** 开源。你可以自由使用、修改和分发本软件，但分发修改版本时需继续遵循 GPL-3.0-only 开源对应源码。

## 第三方项目致谢

MD Studio Offline 建立在优秀的开源社区项目之上，包括但不限于：

- [React](https://react.dev/)、[Vite](https://vite.dev/)、[Tailwind CSS](https://tailwindcss.com/)
- [CodeMirror 6](https://codemirror.net/)、[Markdown-it](https://github.com/markdown-it/markdown-it)
- [KaTeX](https://katex.org/) 与 mhchem（含 SIL OFL 1.1 授权的 KaTeX 数学字体）
- [Mermaid](https://mermaid.js.org/)、[highlight.js](https://highlightjs.org/)
- [DOMPurify](https://github.com/cure53/DOMPurify)、[docx](https://docx.js.org/)、[`@quirekit/math-omml`](https://github.com/quirekit/quirekit)
- [fflate](https://github.com/101arrowz/fflate)、[Lucide](https://lucide.dev/)

各组件的版权声明与许可证全文见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)，同时以非执行数据块内嵌在发行 HTML 中。
