# 参与贡献（Contributing）

感谢你对 MD Studio 的关注！本项目遵循 **GPL-3.0-only** 协议开源，提交代码即表示你同意该代码以相同许可证发布。

## 基本原则

1. **本地优先与隐私保护**：核心文档转换必须在用户浏览器本地完成。请勿引入强制上传文档的云端转换接口、广告 SDK、行为追踪 SDK 或未经用户授权的远程请求。
2. **不丢失用户内容**：遇到无法解析的公式、图表或图片时，应保留原始内容并给出明确提示，不得静默删除正文。
3. **最小且聚焦的改动**：修复问题时请同时添加或更新测试用例，避免无关的大规模重写。

## 获取源码与开发环境

- Node.js **20 及以上**（推荐 22 LTS 或更高）与 npm 10+。
- 可选：Python **3.10+**，仅用于更新第三方声明脚本或运行浏览器端自动化验收测试。
- 构建离线 HTML **不需要** Python 或任何后端服务。

```bash
git clone https://github.com/yanhuangmiao/MD-Studio.git
cd MD-Studio
npm --prefix frontend ci
```

## 本地开发与构建

```bash
# 1. 开发模式预览（离线模式，无后端依赖；在浏览器访问终端提示的 http://127.0.0.1:5173）
cd frontend
npx vite --mode offline

# 2. 构建生产用单文件离线 HTML（输出到 frontend/dist-offline/）
npm --prefix frontend run build:offline

# 3. 更新第三方许可证声明（仅在升级/增删依赖包后需要，需本机已 npm ci 且有 Python）
python scripts/build_notices.py

# 4. 生成并核对数学测试集分类统计
python scripts/math_stats.py
```

## 运行自动化测试

端到端验收测试使用 Python Playwright 驱动 Chromium，对构建出的真实 HTML 进行 `file://` 隔离打开与严格网络拦截测试：

```bash
python -m pip install playwright pypdf
python -m playwright install chromium
python scripts/verify_offline_release.py \
  --html frontend/dist-offline/MD-Studio-0.3.4-Offline.html \
  --out-dir ./test-artifacts
```

测试脚本会检查：模板下拉菜单真实点击命中、数学与化学公式、货币 `$` 区分、XSS 与恶意 SVG 拦截、Mermaid 渲染、媒体查看器、HTML/DOCX 导出、打印专用 DOM 无编辑器界面、草稿刷新恢复、7 种移动/平板视口无横向溢出以及外部网络请求尝试为 0。

## 提交 Pull Request

1. Fork 本仓库并新建特性分支。
2. 保持代码风格与现有 TypeScript 模块一致。
3. 运行 `npm --prefix frontend run build:offline` 确认 TypeScript/Vite 构建通过，并运行上述验收脚本。
4. 在 PR 描述中写明修改内容、关联 Issue、已执行的测试、是否新增外部网络请求或依赖。
