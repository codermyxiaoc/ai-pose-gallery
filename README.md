# AI 角色参考与合成工作台 · 中文版

**5,898 项参考素材**，包括 490 张姿势、2,505 套服装、1,499 张人像、404 组其他素材和 1,000 张原创角色卡。

## 原创角色卡

- 在 `/characters` 中按画风、性别和分类检索。查看大图后可选择「以此卡创作」，或将角色加入合成配方。
- 在 `/character-studio` 中选择套装参考卡、白底六格、灰棚四格或经典设定表。可直接描述设定，也可加入最多四张参考图。使用已配置的 Gemini、GPT Image、千问或豆包接口生成，费用由所选服务商收取。最近 30 张生成结果保存在当前浏览器，请另行下载重要作品。
- 在 `/studio` 中切换「自由组合」和「角色卡模式」。角色卡默认保留原有服装，换装独立于自由组合。姿势、场景和其他素材可继续搭配。

角色卡功能和素材来自 [Anhao 的上游项目](https://github.com/anhao/ai-pose-gallery-zh/tree/b32ad4dbb17cedd50ff4735730bc8f076552dbda)。代码许可见 [LICENSE](LICENSE)。角色卡供个人学习及合法艺术创作参考，请遵守上游素材使用范围，勿将卡片打包转售。

![画廊总览预览](docs/preview.jpg)

![AI 角色合成台预览](docs/studio.jpg)

<details><summary>手机端预览</summary>

![手机端预览](docs/mobile.jpg)

</details>

**上游项目演示：** <https://ai-pose-gallery.anhao.app/>
**原始站点：**
- 姿势库（白模）：<https://ai-pose-gallery.pages.dev/>
- 姿势深度图库（Depth）：<https://ai-pose-depth-gallery.pages.dev/>
- 服装库：<https://ai-costume-gallery.pages.dev/>
- 人像库：<https://ai-portrait-gallery.pages.dev/>

**原有图库作者：** ギア（@giaaibusi）；二次元服装作者：たき AI（[@taki_auto](https://x.com/taki_auto) · [CharaDB](https://charadb-2fi.pages.dev/)）。
**中文版维护：** Anhao · [X @anhao_ai](https://x.com/anhao_ai)
---

## 这是什么

原站是ギア（@giaaibusi）发布的三大 AI 绘画参考图库（姿势、服装、人像），元数据全部为日文，且分散在三个独立站点。本仓库（v2.0）完成了**三站合一、全量中文化、AI 角色合成工作台与 ComfyUI 原生插件升级**：

1. **本地图像与在线素材**：本地提供 11,646 张图片，包含角色卡、姿势白模及深度图、写实与中国历代服装、人像以及其他素材。ギア动漫与 CharaDB 的 1,380 套服装从各自来源站点加载图片。
2. **原有图库全中文元数据** —— 动作体系、姿势分类、服装款式、穿搭标签、人像分区、发长与 51 种细分发型全部译为地道中文，自动组装的生图提示词纯净无日文干扰。
3. **三合一 AI 角色合成工作台（Web Studio）** —— 基于 **React 19 + Tailwind CSS 4 + TypeScript 7 + shadcn/ui + TanStack Router** 构建的响应式多页面应用（兼容 PC / 平板 / 手机）：
   - 从三大图库任意挑选 **人像 + 服装 + 姿势（支持素体白模 / 深度图一键切换）** 组合配方，或一键随机捏人；
   - 支持拖拽、剪贴板粘贴（`Cmd+V` / `Ctrl+V`）或 URL 添加多张自定义附加参考图；
   - 内置 **5 大 AI 图像协议直连**（Google Gemini、OpenAI GPT Image、阿里云百炼 Qwen、字节火山方舟 Doubao、**本地 ComfyUI**），生成记录通过 **IndexedDB** 本地持久化保存。
4. **原生 ComfyUI 自定义节点插件（`custom_nodes`）** —— 本仓库同时是一个即插即用的 ComfyUI 插件！将本项目目录放入 `ComfyUI/custom_nodes/` 即可在 ComfyUI 画布内使用 **姿势 / 服装 / 人像 / 三合一角色配方** 4 个自定义节点（姿势与配方节点内置 `use_depth` 深度图切换，可直接接入 ControlNet Depth）与内置的 **4,494 条中文可视化弹窗选图器**。

---

## 核心功能

### 1. 三大参考图库（姿势 / 服装 / 人像）
- **姿势参考库（`/poses`）**：全身单人・标准系与上半身单人・可爱系共 98 组姿势，提供正面、斜侧、侧面、俯视、仰视 5 个角度，支持**按姿势分组 / 逐张浏览**双模式、卡片内多角度切换，以及 **`[ 素体白模 | 深度图 (Depth) ]` 一键切换预览与下载**。
- **服装参考库（`/costumes`）**：支持按来源与分类筛选写实穿搭、中国历代服装、二次元服装，并按中文标签与英文关键词检索。
- **人像参考库（`/portraits`）**：2 大分区（正脸参考 893 / 造型氛围 606）、4 种发长（短发 / 中发 / 中长发 / 长发）、51 种细分发型，支持**精选题集**与**热门榜单**一键筛选。
- **统一交互体验**：中文关键词实时检索、灯箱高清原图预览与下载、一键「加入合成配方」。

### 2. AI 角色合成台（`/studio`）
- **3+N 参考图组合**：3 个核心槽位（人像 / 服装 / 姿势，姿势槽位内置 `[ 白模 | 深度 ]` 实时切换）+ 任意张自定义附加参考图（点击上传、拖拽文件、剪贴板粘贴、填写图片 URL）。
- **参考拼图预览与导出**：弹窗查看三合一高清参考拼图（`1800×1200` Canvas 实时合成），支持一键下载拼图 PNG。
- **12 种画风预设 & 纯中文结构化提示词**：内置「无预设（跟随参考图）」、写实人像写真、日韩杂志画报、复古胶片写真、2.5D 游戏原画立绘、日系二次元插画、新海诚感动画电影、日式黑白漫画网点、3D 次世代角色渲染、3D 潮玩手办质感、赛博朋克霓虹、角色设定集立绘（纯白底）共 12 种画风，根据已选素材自动组装提示词。
- **5 大 AI 图像协议与高级参数**：
  - **Google Gemini**：`gemini-3.1-flash-image-preview`、`gemini-3-pro-image-preview`、`gemini-2.5-flash-image`（支持宽高比 `aspectRatio`、分辨率 `1K/2K/4K`）
  - **OpenAI GPT Image**：`gpt-image-2.5`、`gpt-image-2`、`gpt-image-1.5`、`gpt-image-1`（支持 `/v1/images/edits` JSON URL 直传 / Multipart 上传、尺寸、质量、背景透明度）
  - **阿里云百炼 Qwen**：`qwen-image-3.0-pro`、`qwen-image-2.1-pro`、`qwen-image-2.0-pro`、`qwen-image-edit-plus`（支持 `multimodal-generation` 多图参考输入、智能改写 `prompt_extend`、水印开关）
  - **字节火山方舟 Doubao**：`doubao-seedream-5-0`、`doubao-seedream-4-5-251128`、`doubao-seedream-4-0-250828`、`doubao-seededit-3-0-i2i-250628`（支持多图融合 `image: [...]`、2K/4K 分辨率）
  - **本地 ComfyUI 工作流引擎**：支持自动将三合一拼图及单张人像/服装/姿势图上传至本地 ComfyUI（`/upload/image`），注入自定义 API 工作流占位符或自动识别节点提交 `/prompt` 队列并轮询取回成品图；支持导入/导出通用 `.api.json` 工作流模板。
- **跨页面后台生图 & IndexedDB 历史记录**：切换页面不会中断正在进行的生图请求；生成结果自动存入浏览器 IndexedDB（避免 `localStorage` 容量限制），支持复用提示词与原图下载。

> 本地 ComfyUI 三图合成（Qwen Image Edit 2509）的模型清单、工作流说明和本地运行方法见 [docs/comfyui-local.md](docs/comfyui-local.md)。

> 导入 API 后的动态高级参数、设定集参考上传与可选显示声明见 [ComfyUI 工作流高级参数](docs/comfyui-workflow-parameters.md)。

> WebSocket 实时进度、HTTP 保底与刷新恢复见 [ComfyUI 任务连接与恢复](docs/comfyui-task-tracking.md)。

### 其他素材与风格预设

- [其他素材图库](/backgrounds) 收录表情、发型、场景、光影、道具、家具六类，共 404 条素材、37 个子分类、1,049 个视图。图库和工作台从本地清单 `data/posewear/materials.local.json` 读取分类与视图，缩略图和大图随项目保存在 `img/other-materials/`。可按类目筛选、搜索，在预览中切换视角或发色，并选用当前视图。[素材来源](https://posewear.pages.dev/#studio)
- 维护时运行 `python scripts/download_posewear_extras.py` 可校验并补齐快照中的文件。加 `--offline` 可在本地逐图解码并重建清单。脚本使用 Pillow；运行图库只需启动项目。
- 选中的其他素材会进入角色合成台的附加参考列表，素材名称和原始描述会自动写入中文提示词。当前工作台包含照片质感、影棚大片、城市街拍、电商白底、胶片氛围和动漫插画等预设。

### 3. ComfyUI 原生自定义节点插件（`comfyui_plugin/`）
将本项目目录放入 `ComfyUI/custom_nodes/ai-pose-gallery-zh` 后，ComfyUI 画布右键菜单 **「AI角色三合一参考图集」** 下自动提供 4 个节点：
- **AI 姿势参考图 (`PoseGalleryNode`)**：输出 `姿势图 (IMAGE)`、`图片ID`、`姿势提示词`（支持 `use_depth` 开关一键切换输出素体白模或深度图）
- **AI 服装参考图 (`CostumeGalleryNode`)**：输出 `服装图 (IMAGE)`、`图片ID`、`中文服装描述`、`英文服装Prompt`
- **AI 人像参考图 (`PortraitGalleryNode`)**：输出 `人像图 (IMAGE)`、`图片ID`、`人像发型描述`
- **AI 角色三合一合成配方 (`CharacterRecipeNode`)**：单节点同时输出 `人像图`、`服装图`、`姿势图（支持 use_depth 深度图切换）`、`三合一拼图` 以及自动组装的 `中文合成Prompt` 与 `英文合成Prompt`，并内置 **4,494 条中文可视化弹窗选图器（含 🌗 深度图预览开关）**与节点内实时缩略图预览。


### 4. 界面语言：中文（默认）/ English / ไทย
- 页面右上角的国旗按钮可切换 **中文 / English / ไทย**，选择会保存在浏览器 `localStorage`；首次访问按浏览器语言自动选择（`th*` → 泰文，`en*` → 英文，其余一律中文）。
- 中文为默认语言且数据不变：英文 / 泰文只是附加的显示层，界面文案在 `src/i18n/locales/`，数据标签（姿势名称、服装名称、分类、标签、发型等）在 `data/i18n/<lang>/`，按原有 id 索引；未翻译的内容自动回退为中文。
- 发送给图像模型的提示词始终使用原始数据，与界面语言无关。

---

## 数据规模

| 图库 | 分类 / 体系划分 | 记录数 | 本地图片文件数 |
| --- | --- | ---: | ---: |
| **姿势库（Pose 白模）** | 全身标准 (365) · 上半身可爱系 (125) | 490 | 980 张（缩略图 `.jpg` + 原图 `.png`） |
| **姿势深度图（Pose Depth）** | 与 490 条姿势 ID 一一对应（`POSE-DB-02`） | 490（共享索引） | 980 张（缩略图 `.webp` + 原图 `.webp`） |
| **服装库（ギア写实）** | 春季 (215) · 夏季 (254) · 秋季 (244) · 冬季 (253) · 泳装 (54) · 礼服 (48) | 1,068 | 2,136 张（缩略图 `.webp` + 原图 `.webp`） |
| **中国历代服装（Shisei）** | 商至清代历代服装（正面 / 斜侧 / 侧面 / 背面多视角） | 57（227 视角） | 454 张（缩略图 `.webp` + 原图 `.webp`） |
| **动漫服装（ギア动漫）** | 春季 · 夏季 · 秋季 · 冬季 · 泳装 · 礼服 | 984 | 原站热链，仓库与发布包不存图 |
| **二次元服装（CharaDB）** | 14 类，中文名称与原始Danbooru标签 | 396 | 原站热链，仓库与发布包不存图 |
| **人像库（Portrait）** | 正脸参考 (893) · 造型氛围 (606) / 短发 (727) · 中发 (376) · 中长发 (260) · 长发 (136) | 1,499 | 2,998 张（缩略图 `.webp` + `1600×2000` 原图 `.webp`） |
| **原创角色卡** | 13 类，写实 919 张、二次元 81 张 | 1,000 | 2,000 张（缩略图与原图） |
| **其他素材** | 表情、发型、场景、光影、道具和家具 | 404 | 2,098 张（含多视角） |
| **合计** | **5 大图库全中文索引（含白模 + 深度双视图）** | **5,898** | **11,646 张** |

---

## 在 ComfyUI 中使用（双模式支持）

### 模式 A：作为 ComfyUI 原生插件安装（在 ComfyUI 画布内选图）

无需安装额外 Python 依赖（直接复用 ComfyUI 自带的 `torch`、`numpy`、`Pillow`、`aiohttp`）：

```bash
ln -s /path/to/ai-pose-gallery-zh /path/to/ComfyUI/custom_nodes/ai-pose-gallery-zh
```

重启 ComfyUI 后：
1. 在画布空白处右键 → **新建节点** → **AI角色三合一参考图集**；
2. 选择 **「AI 角色三合一合成配方 (3-in-1 Recipe)」** 或单个姿势 / 服装 / 人像节点；
3. 点击节点上的 **「🎨 打开三合一选图器」** 按钮（或直接点击节点上的缩略图），即可在弹窗中按分类、视角、发长筛选或中文搜索，一键填入节点并输出 `IMAGE` 张量与中英文 Prompt。

### 模式 B：从 Web 合成台直连本地 ComfyUI API

如果您使用线上网页端（或本地 `pnpm dev`）选图，希望直接调用本机 ComfyUI 生图：
1. 启动本地 ComfyUI 时开启跨域参数：
   ```bash
   python main.py --enable-cors-header "*"
   ```
2. 打开本工作台 **「接口配置」** 页面 → 切换到 **「本地 ComfyUI」** → 点击「检测连接」（默认 `http://127.0.0.1:8188`）；
3. 可直接导入您在 ComfyUI 中通过 `工作流 -> 导出 (API)` 保存的 `.json` 文件（支持 `{{prompt}}`、`{{seed}}`、`{{width}}`、`{{height}}`、`{{composite_image}}`、`{{portrait_image}}`、`{{costume_image}}`、`{{pose_image}}` 占位符，或由系统自动匹配 `CLIPTextEncode` / `KSampler` / `LoadImage` 节点），也可在 **「合成台」** 一键导出内置通用工作流模板。

---

## 技术栈与目录结构

- **前端框架**：React 19.3 + TypeScript 7.0 + Vite 8 (Rolldown)
- **路由与状态**：TanStack Router + TanStack Query + IndexedDB 本地存储
- **样式与组件**：Tailwind CSS 4.3 + shadcn/ui (Radix UI) + Lucide Icons
- **ComfyUI 插件**：Python (`aiohttp` + `Pillow` + `torch`) + LiteGraph Frontend Extension
- **代码质量**：Oxlint + Oxfmt

```text
.
├── __init__.py             # ComfyUI 自定义节点插件根入口 (NODE_CLASS_MAPPINGS / WEB_DIRECTORY)
├── comfyui_plugin/         # ComfyUI 原生插件模块
│   ├── nodes.py            # 姿势 / 服装 / 人像 / 三合一角色配方 4 个 ComfyUI 节点实现
│   ├── routes.py           # ComfyUI PromptServer 本地目录与图片静态服务路由
│   └── web/                # ComfyUI 画布节点缩略图预览与 4,494 张可视化弹窗选图器 (extension.js / style.css)
├── src/
│   ├── components/         # 通用组件、AppLayout 响应式导航、GalleryLightbox 灯箱、RecipeDock
│   ├── routes/             # 页面路由：概览(index)、姿势(poses)、服装(costumes)、人像(portraits)、合成台(studio)、配置(settings)、指南(guide)
│   ├── i18n/               # 界面多语言（中文默认，附加 en / th；locales/ 为界面文案）
│   ├── services/           # 5 大 AI 图像协议客户端 (aiGenerator.ts) 与 Canvas 拼图合成 (canvasComposer.ts)
│   ├── store/              # 全局配方、生图状态与 IndexedDB 历史管理 (studioStore.tsx)
│   ├── lib/                # 数据加载器 (dataLoader.ts) 与 IndexedDB 工具 (idbStorage.ts)
│   └── types/              # 三库数据结构与 5 大 AI 协议类型定义 (gallery.ts)
├── functions/api/proxy.ts  # Cloudflare Pages Functions / Workers 同源 CORS 代理 (/api/proxy)
├── worker.ts               # Cloudflare Workers 入口（静态资源 ASSETS + /api/proxy 路由）
├── wrangler.jsonc          # Cloudflare Workers 配置文件
├── data/
│   ├── pose.json / pose-zh.json                 # 姿势库原始数据 & 中文数据（490 条）
│   ├── costume.json / costume-zh.json           # 服装库原始数据 & 中文数据（1,068 条）
│   ├── portrait.json / portrait-zh.json         # 人像库原始数据 & 中文数据（1,499 条）
│   ├── meta-zh.json / *-meta-zh.json            # 三库中文体系分类元数据与热门榜单
│   ├── i18n/en/ · i18n/th/                      # 英文 / 泰文数据标签（按原有 id 索引，仅用于界面显示）
│   └── translations.csv                         # 日⇄中翻译对照表
├── thumbs/                 # 缩略图目录（姿势根目录 + depth/ + costume/ + portrait/）
├── img/                    # 高清原图目录（姿势根目录 + depth/ + costume/ + portrait/）
├── scripts/
│   ├── download.py         # 四站并发下载器（支持 DATASET=all|pose|depth|costume|portrait）
│   ├── i18n.py             # 日译中词典与人像发型/服装标签映射
│   ├── apply_translation.py# 生成三库 *-zh.json 纯中文数据与检索索引
│   ├── verify.py           # 校验本地图片完整性（存在性 / 大小 / 文件头）
│   └── build.sh            # 构建 Cloudflare 发布目录 dist/
├── skills/                 # Claude Code / Agent 姿势・服装・人像检索技能包
└── README.md
```

---

## 本地开发与构建

需要 **Node.js 20+** 与 **pnpm**：

```bash
# 1. 安装依赖
pnpm install

# 2. 启动本地开发服务器（默认 http://localhost:5173）
pnpm dev

# 3. 类型检查 + 生产构建 + 代码规范检查
pnpm build && pnpm lint
```

### 数据与图片维护脚本（Python 3）

```bash
# 拉取/补全三站图片（已存在的文件自动跳过，支持断点续传）
python3 scripts/download.py
WORKERS=64 python3 scripts/download.py   # 调整并发线程数

# 修改 scripts/i18n.py 词典后，重新生成三库中文 JSON
python3 scripts/apply_translation.py

# 校验全部图片文件是否完整
python3 scripts/verify.py
```

---

## 部署到 Cloudflare（Workers / Pages）

本项目自带 [wrangler.jsonc](wrangler.jsonc) 与 [worker.ts](worker.ts)，同时支持 **Cloudflare Workers（含静态 Assets + `/api/proxy` 同源代理）** 与 **Cloudflare Pages** 部署。

> 💡 **自定义代理域名白名单（可选）**：`/api/proxy` 默认放行五大官方 AI 接口域名，并在切换至阿里云百炼（Qwen）或火山方舟（Doubao）时自动开启。若需通过服务端代理转发自定义中转站，可在 Cloudflare 环境变量或 `wrangler.jsonc` 的 `vars.PROXY_ALLOWED_ORIGINS` 中配置逗号分隔的来源白名单（支持精确域名与泛子域名，如 `https://api.example.com,https://*.openai.com`）。

### 方式一：Cloudflare Workers 自动/命令行部署（推荐，内置 `/api/proxy` 解决千问/豆包跨域）

```bash
# 1. 构建前端与静态资源目录 dist/
bash scripts/build.sh

# 2. 本地或预览环境验证
npx wrangler versions upload

# 3. 正式部署到 Cloudflare Workers
npx wrangler deploy
```

若使用 Cloudflare Dashboard 自动构建 Workers：
- **Build command**：`bash scripts/build.sh`
- **Deploy command**：`npx wrangler deploy`

### 方式二：Cloudflare Pages 部署

1. 登录 Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**
2. 选择本仓库 → 生产分支 `main`
3. 构建设置：

   | 字段 | 值 |
   | --- | --- |
   | Framework preset | `None`（或 `Vite`） |
   | Build command | `bash scripts/build.sh` |
   | Build output directory | `dist` |

---

## Agent 技能（Skills）

`skills/` 下提供 6 个 `SKILL.md` 格式的 Agent 技能，让 AI Agent 检索姿势、服装、人像参考。原有技能的 `references/catalog.csv` 用**相对路径**（`../../img/…`）指向本仓库 `img/`；二次元技能使用原站URL，不重复存图：

| 技能 | 图片数 | 范围 |
| --- | ---: | --- |
| `pose-reference-standard` | 365 | 全身单人・标准系 |
| `pose-reference-upper` | 125 | 上半身单人・可爱系 |
| `pose-reference-all` | 490 | 全部姿势 |
| `costume-reference` | 1,068 | 服装：春夏秋冬・派对礼服・泳装度假（按单品 / 颜色 / 英文关键词检索） |
| `costume-reference-anime` | 396 | CharaDB 二次元服装，联网参考图，独立来源限制 |
| `portrait-reference` | 1,499 | 人像：正脸参考・造型氛围，按发长 / 51 种发型检索 |

```bash
# 在本项目根目录运行
mkdir -p ~/.claude/skills
for d in "$PWD"/skills/*-reference*; do ln -s "$d" ~/.claude/skills/; done
```

原有技能靠相对路径读取 `img/`，请**软链**而不是复制，并保留整个仓库。`costume-reference-anime` 使用原站URL，不保存图片，且适用独立来源限制。组合参考时须分别遵守各来源条件。

---

## 二次元服装（CharaDB）

新增 **たき AI（[@taki_auto](https://x.com/taki_auto)）** [CharaDB](https://charadb-2fi.pages.dev/) 公开版 **396 套**二次元服装：服装页与 ComfyUI 选图器均支持按 **`[ 全部 | 现实 | 二次元 ]`** 一级分类、14 个二级分类及单品颜色标签筛选，支持中文名称、英文 Danbooru 标签和编号检索。

- **在线原图加载**：根据[原作者 LICENSE](https://github.com/taki-ttt/charadb/blob/main/LICENSE)（标签为 CC0，图片仅作参考且禁止再分发、禁止用于真人或未成年人用途），本仓库仅收录中文翻译与标签元数据（`data/costume-anime-zh.json`），图片直接从原站在线加载，不随本仓库打包分发。
- **数据更新脚本**：
  ```bash
  python3 scripts/import_charadb.py
  ```
# ai-pose-gallery
