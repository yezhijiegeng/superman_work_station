# 第 2 课 · GitHub Actions 的五个零件

## 这一节要解决的问题

看别人的 `.github/workflows/*.yml` 像看天书：`on`、`jobs`、`steps`、`uses`、`needs` 全是新词。
其实整份文件只有 **五个零件**，认全了就能读懂 90% 的仓库。

## 一份最小工作流

```yaml
name: hello                      # ① 流水线名字（显示在 Actions 页面）

on:                              # ② 什么时候触发
  push:
    branches: [main]

jobs:                            # ③ 干什么活（一个或多个 job）
  greet:
    runs-on: ubuntu-latest       # ④ 在哪种机器上跑
    steps:                       # ⑤ 具体步骤，从上到下
      - name: 打招呼
        run: echo "hello, ${{ github.actor }}"
```

### ① workflow：一个 `.yml` 文件 = 一条流水线

放在 `.github/workflows/` 下，文件名随意，但只会读这个目录。

### ② 事件：`on`

最常用的四个：

| 事件 | 什么时候跑 | 典型用途 |
| --- | --- | --- |
| `push` | 推送到指定分支 | 主干校验、发布 |
| `pull_request` | 开/更新 PR | 合并前校验 |
| `workflow_dispatch` | 手动点按钮 | 补发、重跑 |
| `schedule` | cron 定时 | 巡检、周报 |

```yaml
on:
  push:
    branches: [main]
    paths: ["src/**", "package.json"]   # 只有这些文件变了才跑
  pull_request:
  workflow_dispatch:
```

### ③ job：一件独立的工作

- 每个 job **默认并行**，互相看不到对方的工作目录。
- 需要顺序就写 `needs`：

```yaml
jobs:
  verify:
    runs-on: ubuntu-latest
    steps: [...]
  deploy:
    needs: verify            # verify 成功才轮到它
    runs-on: ubuntu-latest
    steps: [...]
```

- 想按条件跳过：

```yaml
  deploy:
    needs: verify
    if: github.ref == 'refs/heads/main'
```

> `if` 写在 job 上表示「整段跳过」，写在 step 上表示「这一步跳过」。

### ④ runner：跑在什么机器上

`runs-on: ubuntu-latest` 是最常见的选择。还有 `windows-latest`、`macos-latest`，或自建 runner。

关键认知：**runner 每次都是全新的干净机器**。上一个 job 留下的文件不会带到下一个 job——这正是为什么产物要用 artifact 传。

### ⑤ step：一步

两种写法：

```yaml
steps:
  - name: 跑命令                      # 用 shell
    run: npm test

  - name: 用现成的 action             # 用别人封装好的
    uses: actions/checkout@v4
    with:
      fetch-depth: 0
```

- `run`：执行一条命令，默认 shell 是 `bash`（Linux/macOS）。
- `uses`：调用一个 action。
- `with`：给 action 传参数。
- `id`：给这一步起名，后续可以用 `steps.<id>.outputs.xxx` 取值。
- `env`：环境变量。

## 三个必背的上下文

```yaml
${{ github.sha }}        # 这次运行的完整 commit 哈希
${{ github.ref }}        # refs/heads/main 或 refs/pull/12/merge
${{ github.actor }}      # 谁触发的
${{ secrets.MY_TOKEN }}  # 仓库/组织里配置的密钥
${{ steps.deploy.outputs.page_url }}   # 某一步的输出
```

`${{ }}` 里是表达式，不要和 shell 的 `${}` 搞混：

```yaml
- run: echo "分支是 ${{ github.ref_name }}"     # 表达式先展开，再交给 shell
```

## 权限与密钥

**权限默认给太多**。从 2023 年起 GitHub 收紧了默认值，但显式声明仍然是最佳实践：

```yaml
permissions:
  contents: read        # 读代码
  pages: write          # 写 Pages
  id-token: write       # 换取 OIDC 身份
```

原则：**只给它干活需要的那几项**。

密钥永远不进代码：

```yaml
- run: ./deploy.sh
  env:
    API_KEY: ${{ secrets.API_KEY }}
```

不要在 `run` 里 `echo $API_KEY` 调试——日志是公开的（私有仓库里也长期留存）。

## 常见坑（这些踩过一次就记住了）

**YAML 缩进错。** 2 个空格，不能混 Tab。缩进错的工作流会直接解析失败。

**`cache: npm` 但仓库没有 lockfile。** `actions/setup-node` 会报 "Dependencies lock file is not found"。
这也是本仓库专门提交 `package-lock.json` 的原因之一。

**fork 来的 PR 拿不到 secrets。** 这是安全设计，不是 bug。需要密钥的检查别放在 PR 阶段。

**`actions/upload-artifact@v3` 已下线。** 版本号写错会直接报错。记住 v4。

**`pull_request` 的 `github.ref` 是 `refs/pull/N/merge`。** 所以「只在 main 发布」的判断要写 `github.event_name == 'push' && github.ref == 'refs/heads/main'`。

**job 之间不共享文件。** 忘了 upload/download artifact，部署 job 里会得到空目录。

## 本课练习

在本仓库根目录执行：

```bash
mkdir -p .github/workflows
```

新建 `.github/workflows/learn.yml`，写一条只有三步的工作流：

1. checkout
2. `node -v`
3. `echo "触发人 ${{ github.actor }}，分支 ${{ github.ref_name }}"`

推上去，在仓库的 **Actions** 标签里找到它，点开看每一步的日志。

下一课：[写第一个工作流](./03-写第一个工作流.md)
