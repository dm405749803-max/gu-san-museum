# 古伞文化馆 · 项目规约

本文件适用于项目根目录及其所有子目录。参与本项目的编码 Agent 必须遵守以下规则。

## 项目是什么

一个展示中国传统油纸伞的网页文化馆。形态固定为「图鉴型」：
左侧伞目录 + 中间 3D 展台 + 下方文化解说。单页，无跳转。

作者是零基础，不会写代码。所有代码必须简单、可读、可解释。

## 唯一目标

让一个从没认真看过油纸伞的人，在 3 分钟内理解：
「一把油纸伞由什么构成、它为什么好看」。

## 给零基础作者的名词解释

| 名词 | 通俗解释 |
| --- | --- |
| `AGENTS.md` | 项目说明书，编码 Agent 每次开工先读它 |
| HTML | 网页的骨架 |
| CSS | 网页的样式，例如颜色、字号和间距 |
| JavaScript（简称 JS） | 让网页动起来的编程语言 |
| JSON | 一种“名字: 值”的数据格式，例如：`"骨数": 24` |
| ES Module | JavaScript 的一种文件组织方式，不用深究 |
| Three.js | 现成的 3D 引擎，编码 Agent 调用它把伞画出来，用户不用了解原理 |
| CDN + importmap | 直接从网上引用 Three.js，不用下载安装 |
| Vite / Webpack / npm | 常见的开发工具，本项目都不用 |
| React / Vue / Tailwind / R3F / Babylon | 常见的框架和 3D 库，本项目都不用 |
| `index.html` | 正式对外的网页 |
| `lab.html` | “调参台”网页：左边拖动控制条，右边实时查看伞的变形；`lab` 是实验室 |
| `src/umbrella.js` | “伞配方”文件：一把伞由哪些部件组成、怎么开合，公式都写在这一个文件里；`src` 是源代码文件夹 |
| `scene.js` | “展台布置”文件：决定灯光从哪里照、相机放在哪里、背景使用什么颜色；`scene` 是场景 |
| `app.js` | 页面总控 |
| `umbrellas.json` | 伞档案表 |
| `assets/textures/` | 素材文件夹中的材质文件夹 |
| `bamboo-rib.png` | `bamboo`（竹子）+ `rib`（伞骨），表示伞骨竹材质图 |
| `wood-handle.png` | `wood`（木头）+ `handle`（手柄），表示手柄木材质图 |
| `createUmbrella(params)` | “创建伞”的函数；括号里的 `params` 是参数，也就是配方里的可填项 |
| `Group` | 把中棒、伞骨和伞面等零件打包成的“一整把伞” |
| `ribCount` | `rib`（伞骨）+ `count`（数量），表示骨数 |
| `openAmount` | `open`（打开）+ `amount`（程度），表示开合量 |
| `canopyRise` | `canopy`（伞面）+ `rise`（隆起），表示伞面弧垂 |
| OrbitControls | `orbit`（环绕）控制器，也就是“鼠标拖动旋转、滚轮缩放” |
| `MeshPhysicalMaterial` | 仿真材质，能做出纸、玻璃这类“透光但不透明”的质感 |
| `transmission` | 透光率，范围是 0 到 1，数值越大越透 |
| `roughness` | 粗糙度 |
| `canopyColor` | `canopy`（伞面）+ `color`（颜色），表示伞面颜色 |
| `thickness` | 厚度 |
| `ior` | 折射率，表示光穿过伞面时的弯折程度 |
| `transparent` | 透明 |
| `castShadow` | 投射影子，伞骨要打开这个开关 |
| `receiveShadow` | 接收影子，伞面要打开这个开关；伞骨剪影依靠它和 `castShadow` 配合形成 |
| UV 映射 | 把平面图片贴到 3D 曲面上的对应规则 |
| SVG | 矢量图，一种图片格式 |
| bug | 程序里的错误 |
| VR | 虚拟现实 |

## 技术栈（锁定，未经用户明确同意不得更换或新增）

- 纯 HTML + CSS + 原生 JavaScript（ES Module）
- 3D 使用 Three.js，通过 CDN + importmap 引入，版本锁定为 `0.169.0`
- 不使用任何构建工具（不用 Vite / Webpack / 不安装 npm 包）
- 不使用任何框架（不用 React / Vue / Tailwind）
- 不引入额外 3D 库（不用 R3F / Babylon）

## 目录约定

```text
gu-san-museum/
├── AGENTS.md
├── index.html          正式页面
├── lab.html            调参台（开发自用，不上线）
├── data/
│   └── umbrellas.json  全部伞的数据，唯一数据来源
├── src/
│   ├── umbrella.js     伞的生成器（本项目核心资产）
│   ├── scene.js        场景、灯光、相机
│   └── app.js          页面逻辑
├── assets/
│   ├── patterns/       伞面纹样图（已备好 8 张）
│   ├── textures/       竹、木材质图
│   ├── craft/          工艺步骤插画
│   └── misc/           背景、分享图
└── tools/              自用小工具
```

## 已有素材（不要引用清单以外的文件名）

`assets/patterns/`：

- `peony-crimson.png`
- `westlake-ink.png`
- `plum-ink.png`
- `lotus-scroll.png`
- `crane-cloud.png`
- `bat-fortune.png`
- `rain-bamboo.png`
- `cloud-thunder.png`

`assets/textures/`：

- `bamboo-rib.png`
- `wood-handle.png`

`assets/misc/`：

- `hall-bg.png`
- `share-cover.png`

`assets/craft/`：

- `craft-01.png` 至 `craft-08.png`

如果需要一张清单里没有的图片，先停止工作并告诉用户需要生成什么图片、什么尺寸、什么内容。等待用户生成并放入项目后再继续，不得使用占位图或生成 SVG 凑数。

## 核心架构原则（违反即为 bug）

1. 所有伞共用同一个生成器。`src/umbrella.js` 里只能有一个 `createUmbrella(params)` 函数，接收参数并返回一个 Three.js `Group`。任何伞的差异都只能通过参数表达，不得为某把伞编写特例分支。
2. 新增一把伞只允许修改 `data/umbrellas.json`，不得修改 `src/` 下任何文件。如果做不到，说明抽象有误，应重构生成器，而不是增加特例。
3. 代码里不得硬编码任何一句文化文字。所有文字必须来自 `umbrellas.json`。
4. 伞面必须支持透光，使用 `MeshPhysicalMaterial` 的 `transmission`。逆光时伞骨必须在伞面上投出剪影。这是本项目的视觉核心，不得简化。
5. 伞面贴图使用极坐标 UV 映射。贴图是一张正圆平面图，映射到锥面后圆心必须位于伞顶，图案不得扭曲。

## 内容真实性规则（最高优先级）

1. 任何涉及朝代、年份、地名、人名、非遗名录的表述，在 `umbrellas.json` 中必须有对应的 `_source` 字段写明来源。
2. 无法给出确切来源时，`_source` 写 `null`，并在该条文字末尾添加「【待核实】」。
3. 严禁为了内容丰满而编造年份、匠人姓名或非遗编号。宁可留空。

## 视觉方向

颜色从油纸伞题材本身提取：桐油纸的暖黄、竹青、朱砂、墨、雨天青灰。

明确禁止「米白底 + 陶土橙（`#D97757` 附近）」这种通用 AI 长相。

主视觉是 3D 伞，所以页面本身必须安静：不添加多余装饰、不添加渐变卡片、不添加 `01/02/03` 编号装饰。

## 怎么与用户配合

- 用户是零基础，解释时不得使用未说明的英文术语。
- 改动超过两个文件时，先说明方案并等待用户确认，不得直接动手。
- 每次修改完成后必须告诉用户三件事：修改了哪些文件、应该打开哪个页面、应该看到什么。
- 用户说「不对」时，只修改用户指出的那一处，不得顺手修改其他内容。

## 明确不做（不得自行添加）

- 不做登录、收藏、评论、后台、电商、多语言或 VR。
- 不生成占位图，不用假数据冒充真实内容。
