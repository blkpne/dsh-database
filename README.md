# dsh-database

[English](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/README.en.md) · [npm](https://www.npmjs.com/package/dsh-database)

让 [DeepSeek Harness](https://www.deepseek.com/harness/) 用自然语言查询已授权的数据库，从一个问题继续追问、核对证据。

[场景演示](#场景演示) · [开始使用](#开始使用) · [能力与安全](#能力与安全) · [文档与反馈](#文档与反馈)

## 场景演示

真实 DSH 双轮对话，使用 PostgreSQL 合成数据，画面为中文界面。

[阅读静态版与原图](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/examples/real-scenarios/README.md)。GIF 用于概览；手机上细读请打开各节原图，或下载 MP4 暂停查看。

### 开发排障：支付成功，订单为何仍未更新？

从订单 D1001 开始，核对支付、订单状态和处理记录，再追问：**还有多少订单受影响，是否都是同一种失败？**

实录查到 6 单异常、涉及金额 1,294，并区分出两类处理线索。关联记录帮助缩小排查范围，但尚不能证明代码根因。

[静态结果与关键帧](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/examples/real-scenarios/README.md#支付排障-payment-debugging) · [MP4 下载](https://github.com/blkpne/dsh-database/raw/refs/heads/preview/readme-scenarios-20261117/docs/assets/demos/scenario-debug.zh.mp4)

![开发排障实录：从单笔支付异常追问影响范围与处理证据，中文 DSH 界面](docs/assets/demos/scenario-debug.zh.gif)

### 业务探索：大促带来的新客户，后来还会回来吗？

先定义活动新客和完整的 30 天观察窗口，再追问：**按首购品类拆开，活动与非活动客户的差异还在吗？**

两组各 120 人，复购率分别为 30% 和 40%；按品类拆分后，美妆均为 20%、家居均为 50%。客群构成影响整体比较，这不是活动效果的因果证明。

[静态结果与统计口径](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/examples/real-scenarios/README.md#活动复购-customer-retention) · [MP4 下载](https://github.com/blkpne/dsh-database/raw/refs/heads/preview/readme-scenarios-20261117/docs/assets/demos/scenario-growth.zh.mp4)

![业务探索实录：定义活动新客和 30 天窗口，再按品类追问复购差异，中文 DSH 界面](docs/assets/demos/scenario-growth.zh.gif)

### 运营核查：哪些订单迟迟未发货，却不是因为缺货？

先查已支付超过 48 小时仍未发货的订单，排除预售、退款和挂起，再追问：**订单分配仓库的可用库存，能覆盖每条商品明细吗？**

6 单候选中，3 单库存足够、2 单不足、1 单库存未知。形成的是人工核查清单，库存快照不能证明延迟原因，也不保证可以立即发货。

[静态核查清单与关键帧](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/examples/real-scenarios/README.md#履约核查-fulfillment-review) · [MP4 下载](https://github.com/blkpne/dsh-database/raw/refs/heads/preview/readme-scenarios-20261117/docs/assets/demos/scenario-fulfillment.zh.mp4)

![运营核查实录：筛选逾期未发货订单，再按仓库核对全部商品的可用库存，中文 DSH 界面](docs/assets/demos/scenario-fulfillment.zh.gif)

不看动画也可阅读上面的结果摘要与[完整静态版、数据和查询](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/examples/real-scenarios/README.md)。录制环境为 DSH 0.2.2-rc.1、插件 0.1.5、DeepSeek-V4.1-Flash High；三个 schema 位于同一个数据库。录像按正常速度节选，剪去等待与部分技术重试；插件负责只读取数，Agent 与宿主工具负责分析和呈现。

## 开始使用

先打开 DSH，再选择一种插件安装方式，最后连接并授权数据库。需要可访问的数据库、只读账户，以及 DSH 中已配置的模型。

### 安装 DSH

从 [DSH 官网](https://www.deepseek.com/harness/) 下载桌面端，支持 macOS（Apple 芯片）与 Windows（64 位）。已有 DSH 可直接进入下方插件安装步骤。

#### 启动 Web

也可安装 Node.js 后，按官网方式启动 Web：

```sh
npx @deepseek-ai/dsh web
```

打开终端提示的地址，按宿主引导完成设置。Node.js 要求和已测宿主见[兼容性](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/compatibility.md#宿主与平台)。

### 界面安装（推荐）

1. 在 DSH 侧栏打开「**插件**」→「**添加插件**」。
2. 输入 `dsh-database`，核对包名与来源，点击「**安装**」。
3. 安装完成后选择「**立即启用**」，按宿主提示处理重启。

![GUI 添加插件入口：输入 dsh-database，尚未完成安装](docs/assets/demos/plugin-install.png)

本次 GUI 实测停于 `oracledb` 安装脚本授权，未批准执行；随后通过下方 CLI `--ignore-scripts` 安装成功。[查看 CLI 安装后的真实状态](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/assets/demos/plugin-installed.png)。此图只展示 GUI 输入，不代表完整 GUI 安装已通过。

以上入口以 DSH 0.2.2-rc.1 为准，不依赖插件索引。「发现」需要启用实验性自定义索引并添加可信来源，并非默认可搜索到本插件。[官方安装说明](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.2.2-rc.1/packages/client/ui-plugin-manager/README.zh.md)

### 命令行安装（可选）

以下命令面向 Web 的 `web` Profile，与界面安装二选一。没有 `dsh` 命令时，先运行 `npm install --global @deepseek-ai/dsh@latest`。

先停止正在运行的 `web` Profile，再安装插件并重启同一个 Profile：

```sh
dsh plugin --profile web add dsh-database@latest --ignore-scripts
dsh --profile web --host 127.0.0.1 --port 3080 --no-open
```

打开终端输出的登录链接。使用其他 Profile 或启动参数时保持一致；Windows PowerShell 可用 `npm.cmd` / `dsh.cmd`。

### 连接、保存与第一次提问

1. 打开侧栏「**数据库**」，填写地址、数据库名和只读账户；远程连接建议在「高级设置」中要求 TLS。
2. 点击「**测试连接**」，成功后「**保存**」。测试不会自动保存，也不会开启 Agent 访问。
3. 检查「**授权规则**」，保存会话范围与能力，再开启「**Agent 访问**」。默认范围是当前宿主全部会话，可按任务收窄。
4. 在已授权会话中开始提问。首次保存后的引导可复制提示词，由你选择会话并发送。

> 使用「业务分析库」，先查看可访问的表和相关字段，再统计订单数量，并说明统计口径。

[观看首次连接动画（GIF）](https://github.com/blkpne/dsh-database/raw/refs/heads/preview/readme-scenarios-20261117/docs/assets/demos/first-connection.zh.gif) · [MP4 下载](https://github.com/blkpne/dsh-database/raw/refs/heads/preview/readme-scenarios-20261117/docs/assets/demos/first-connection.zh.mp4) · [静态操作步骤](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/examples/real-scenarios/README.md#首次连接-first-connection)

![首次连接的真实填写页面，中文 DSH 界面](docs/assets/demos/first-connection-form.png)

首次连接动画末段 12 秒为同一已保存回答的真实回看，已在画面中标注；不是重新生成回答。

模型在「设置 → 模型」中单独配置；数据库连接成功不代表模型已就绪。连接字段、私有 CA 和完整操作见[使用指南](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/usage.md)。

## 能力与安全

支持 **MySQL、MariaDB、PostgreSQL、SQL Server、Oracle、MongoDB**。提供连接管理、结构发现、只读查询、会话授权、调用额度与诊断记录。

- **访问默认关闭。** 可仅授权结构发现；查询仍应配合数据库只读账户和权限约束。插件不提供数据库写入或图表工作台。
- **按环境选择 TLS。** Web 新建默认不要求加密，不是“优先 TLS”；已有连接设置保持不变。[各驱动行为与证书配置](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/usage.md#tls-连接)
- **控制数据范围。** 结果会进入 Agent 上下文，可能由宿主留存或发往所配置的模型服务。凭据由 DSH 管理，默认本地存储不承诺静态加密。[数据与凭据说明](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/usage.md#查询数据如何使用)

## 遇到问题

侧栏没有「数据库」时，检查安装的 Profile、启用状态和重启提示；Agent 看不到工具时，检查访问开关与已保存授权。缺少 pnpm 时按宿主提示安装，CLI 可用 `npm install --global pnpm@latest`。[版本、安装与连接排障](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/usage.md#故障排查)

## 文档与反馈

[使用指南](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/usage.md) · [工具参考](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/reference.md) · [兼容性](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/compatibility.md) · [贡献指南](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/CONTRIBUTING.md) · [更新日志](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/CHANGELOG.md)

问题与建议请到 [GitHub Issues](https://github.com/blkpne/dsh-database/issues/new/choose)，附版本、复现步骤和脱敏错误。安全问题请按[安全报告指引](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/SECURITY.md)处理。

[MIT](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/LICENSE) · 由 [blkpne](https://github.com/blkpne) 维护
