# 超级个体工作台 · SOLO OS

一人公司的操作系统原型。把「目标 → 任务 → 内容 → 复盘」四件事收进一屏，顺手附上一条真实的 CI/CD 流水线。

- 零依赖：没有框架、没有 `node_modules`、没有构建工具链
- 零后端：数据存在浏览器 `localStorage`，导出一份 JSON 就能带走
- 有流水线：`.github/workflows/pipeline.yml`，校验 → 构建 → 发布全自动

## 快速开始

```bash
cd superman_work_station
npm run dev        # http://localhost:5173
```

页面是 ES Module 写的，**不能双击 `index.html` 打开**（浏览器会拦截 `file://` 下的模块加载），必须走本地服务器。

## 常用命令

| 命令 | 做什么 |
| --- | --- |
| `npm run dev` | 启动本地静态服务器（默认 5173，可用 `PORT` 覆盖） |
| `npm run lint` | 语法检查 + 仓库规矩（禁用 eval / new Function / debugger） |
| `npm test` | 12 个单元测试，覆盖状态层全部业务规则 |
| `npm run build` | 生成 `dist/`，并写入带哈希的产物清单 `build.json` |
| `npm run verify` | 上面三件事一次跑完，等同于 CI 里干的事 |

## 界面

| 视图 | 内容 |
| --- | --- |
| **总览** | 今日杠杆任务 Top 3、四个核心指标、目标进度、内容流水、本周习惯 |
| **目标** | OKR：目标 + 可数的关键结果，`+/-` 直接推进 |
| **任务** | 待办 / 进行中 / 已完成三列看板，点 `→` 推进一档 |
| **内容** | 灵感 → 草稿 → 打磨 → 已发布，四阶段流水线 |
| **复盘** | 做对了什么 / 卡在哪里 / 下周只做三件，右侧数据对照 |

细节：

- `⌘K` / `Ctrl+K` 打开命令面板，可跳转、切换主题、导出数据、重置
- 左侧「深度工作」是 25 分钟专注计时器，完成后累计番茄数
- 明暗两套主题，跟随按钮切换，刷新后保持
- 所有改动即时写入 `localStorage`（键名 `solo-os:v1`），关掉再开还在
- 命令面板里的「导出数据 JSON」可以把整个工作台带走

## 目录结构

```text
superman_work_station/
├── .github/workflows/pipeline.yml   # 流水线：verify → deploy(Pages)
├── src/
│   ├── index.html
│   ├── styles/main.css              # 设计 token + 全部样式，无框架
│   └── js/
│       ├── store.js                 # 状态层：纯函数 + 极简订阅（可被 Node 直接测试）
│       ├── seed.js                  # 首次打开时的演示数据
│       └── app.js                   # 视图层：渲染 + 事件 + 命令面板
├── scripts/
│   ├── dev.mjs                      # 本地静态服务器
│   ├── lint.mjs                     # 静态检查
│   └── build.mjs                    # 构建 + 产物清单
├── test/store.test.mjs              # node:test 单测
└── docs/ci-cd/                      # CI/CD 六课（从这里开始学）
```

## 为什么这样分层

`store.js` 里没有一个 DOM 操作，全部是「输入旧 state，返回新 state」的纯函数。
好处很直接：这些规则可以在 Node 里被 `node:test` 直接调用，不需要浏览器、不需要 jsdom。
`app.js` 只负责把 state 变成 HTML、把点击翻译成 store 操作——所以它从来没有被单测覆盖，也不需要有。

这条分界线就是本项目能被 CI 有意义地验证的前提。

## 学 CI/CD

`docs/ci-cd/` 是一套配套课程，全部围绕这个仓库：

1. [CI/CD 到底是什么](docs/ci-cd/01-概念-CI-CD.md)
2. [GitHub Actions 的五个零件](docs/ci-cd/02-Actions-的五个零件.md)
3. [写第一个工作流](docs/ci-cd/03-写第一个工作流.md)
4. [逐行拆解本仓库的流水线](docs/ci-cd/04-逐行拆解流水线.md)
5. [发布、密钥与权限](docs/ci-cd/05-发布-密钥-权限.md)
6. [练习与验收](docs/ci-cd/06-练习与验收.md)

## 部署

推到 GitHub 的 `main` 分支，在仓库 **Settings → Pages** 把 Source 设为 **GitHub Actions**，
之后每次 push 都会自动发布到 `https://<用户名>.github.io/<仓库名>/`。

资源全部使用相对路径，因此项目型 Pages 的子路径部署可以直接工作。

## 已知取舍

- 定位是原型：没有路由（视图状态不写进 URL），刷新会回到总览。
- 没有资源指纹：浏览器可能缓存旧版 `app.js`。这是练习 6 的题目。
- 没有多端同步：数据只在本机。要做同步就得引入后端或第三方 BaaS，那属于下一个阶段。
