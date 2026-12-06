# 微信直开上线与每日 09:00 自动更新部署指南

本指南带你用 **GitHub + GitHub Actions + 腾讯云 EdgeOne Pages** 零成本上线「数理实习观测站」，实现：
- **国内免翻墙、微信聊天内直接点击秒开**（支持单岗位直达链接 `#job/<id>` 和长按保存带二维码的分享海报）
- **每天北京时间早上 09:00 云端自动更新数据库**（自动巡检在招状态、补充新发布岗位，并触发 EdgeOne Pages 自动重新部署）

---

## 第一步：把本项目推送到 GitHub

1. 在 [GitHub](https://github.com/new) 新建一个仓库（例如 `math-physics-interns`，建议先设为 **Public**，GitHub Actions 免费额度无上限）。
2. 在本机 PowerShell 中进入项目目录并提交推送：

```powershell
cd "C:\Users\方正\Documents\Codex\2026-12-03\qi\work\physics-desk"

# 1. 先跑一遍本地校验与离线预览生成
.\scripts\setup-and-verify.ps1

# 2. 提交全部更新
git add .
git commit -m "feat: upgrade WeChat UI, consolidate 43 roles, add daily 09:00 GitHub Actions updater"

# 3. 绑定你的 GitHub 仓库并推送（把下面的 <你的用户名> 换成你的 GitHub ID）
git branch -M main
git remote add origin https://github.com/<你的用户名>/math-physics-interns.git
git push -u origin main
```

---

## 第二步：开启 GitHub Actions 每天 09:00 自动更新

1. 打开你的 GitHub 仓库 → **Settings** → **Actions** → **General**。
2. 滑到底部 **Workflow permissions**，勾选 **Read and write permissions**，点击 **Save**（允许自动巡检机器人把新数据写回 `public/data/catalog.json`）。
3. 切到仓库顶部的 **Actions** 标签页，在左侧找到 **「每日 09:00 自动更新实习数据库」**：
   - 点击右侧 **Run workflow** 手动试跑一次，确认绿灯通过。
   - 此后每天 **北京时间 09:00**（`cron: '0 1 * * *'` UTC）会自动运行。

### 可选：为新抓到的英文岗位自动翻译中文
如果希望每天自动抓取的新英文岗位（如 NVIDIA / WorldQuant / Meshy / Apple）自动翻译为地道中文：
- 进入仓库 **Settings** → **Secrets and variables** → **Actions** → **New repository secret**：
  - `LLM_API_KEY`：你的兼容 OpenAI 格式 API Key（例如 DeepSeek / 硅基流动 / OpenAI）
  - `LLM_BASE_URL`（可选）：例如 `https://api.deepseek.com/v1`
  - `LLM_MODEL`（可选）：例如 `deepseek-chat`
- 不配置也不影响运行，程序会自动保留官方英文要求原文并附上中文标签。

---

## 第三步：绑定腾讯云 EdgeOne Pages（生成微信直开链接）

1. 登录 [腾讯云 EdgeOne Pages 控制台](https://console.cloud.tencent.com/edgeone/pages)（免费套餐即可，支持国内 CDN 加速）。
2. 点击 **创建项目** → 选择 **连接 Git 仓库（GitHub）** → 授权并选择 `math-physics-interns`。
3. 关键构建配置（非常重要）：
   - **生产分支**：`main`
   - **构建命令**：留空（不需要构建步骤）
   - **输出目录（Output Directory）**：填写 `public`
4. 点击 **开始部署**，约 30 秒后你会获得一个正式 HTTPS 访问域名（例如 `https://xxx.edgeone.app`，若你有已备案域名也可在项目设置中绑定自定义域名）。
5. **自动联动效果**：以后每天早上 09:00 GitHub Actions 更新完 `public/data/catalog.json` 并推送到 `main`，EdgeOne Pages 会在 1 分钟内自动重新部署！

---

## 第四步：在微信里验证与分享

1. 把获得的 HTTPS 链接发到微信「文件传输助手」测试直接打开：
   - 底部固定导航栏可切换 **发现 / 收藏 / 进度 / 官网**
   - 点击顶部 **分享** 或岗位卡片右上角的分享图标，可直接复制微信推广文案，或生成**带二维码的海报图（微信内长按图片即可转发/保存）**
   - 任意岗位分享出的 `#job/<id>` 链接在微信点开后会自动弹出该岗位详情卡片
