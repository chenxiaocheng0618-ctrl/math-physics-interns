# 数理实习观测站（physics-desk）

面向 2029 届数学与物理研究生的名企实习汇总网站（上海优先），支持微信聊天内直接打开、单岗位卡片分享与海报生成，并通过 GitHub Actions 每天北京时间 **09:00** 自动巡检更新数据库。

## 核心目录结构

- `public/`：纯静态前端站点（零外部 CDN 依赖，直接作为 EdgeOne Pages 输出目录）
  - `data/catalog.json`：统一岗位数据库（含 43 个在招岗位、11 个官方直达入口、2 家 Apple 上游供应链监控名单）
  - `data/update-log.json`：每日 09:00 自动巡检日志
  - `share-card.js`：内置纯 JS 二维码生成器与高分辨率微信分享海报渲染器
  - `app.js` / `styles.css` / `index.html`：支持移动端底部导航、Bottom Sheet 筛选抽屉、微信防裁切详情弹窗、投递备注与本地进度导入导出
- `scripts/`
  - `daily_update.py`：每日 09:00 自动巡检与新岗发现脚本（Workday / Greenhouse / Ashby / SmartRecruiters / Apple）
  - `validate_catalog.mjs`：数据库严格 Schema 校验门禁
  - `export_offline.mjs`：一键打包单文件离线预览 HTML 到 `../../outputs/数理实习观测站-新版预览.html`
  - `setup-and-verify.ps1`：本机一键校验与预览脚本
- `.github/workflows/daily-update.yml`：每天北京时间 09:00 定时任务

## 快速上手与部署

详细步骤见 [DEPLOY_WECHAT.md](./DEPLOY_WECHAT.md)。
