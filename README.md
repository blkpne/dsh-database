# dsh-database

[English](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/README.en.md) · [npm](https://www.npmjs.com/package/dsh-database)

让 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 的 Agent 在授权范围内探索数据库、只读取数，回答业务问题。

[场景演示](#场景演示) · [开始使用](#开始使用) · [能力与安全](#能力与安全) · [文档与反馈](#文档与反馈)

## 场景演示

三种问题，同一份 PostgreSQL 合成数据。以下结果由插件实际执行结构发现和只读查询得到。

![三个场景自动轮播：经营概览、退款异常定位、陌生库结构探索；下方有静态结果与文字索引](docs/assets/scenarios.zh.gif)

动画是**实际查询结果的重新排版，不是产品界面录像或新 Agent 对话**。插件负责受控只读取数，Agent 与宿主工具负责分析和绘图；插件没有图表工作台。无需等待动画，下方文字可直接阅读；完整静态图与复现步骤见[阅读无动画静态版](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/examples/ecommerce/README.md)。

统计口径：按订单支付月份归集；净收入指成交额减对应订单退款，不代表退款实际发生月份。

### 经营概览：订单增长，净收入跟上了吗？

> 按月汇总已支付订单、成交额与退款，比较净收入增速。

1—3 月订单从 **400 → 500 → 600**，净收入从 **95,000 → 118,750 → 132,000 元**。3 月订单环比增长 20%，净收入只增长 11.16%。

[经营概览静态图](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/assets/scene-overview.zh.png)

### 异常溯源：退款集中在哪个渠道？

> 拆分月份与渠道，定位退款率升高的位置，区分数据事实与原因猜测。

2 月已支付订单的退款率为 **5%**，3 月订单为 **12%**。3 月付费广告订单对应退款 **16,000 元，占 3 月订单退款的 88.89%**，该渠道订单退款率为 **19.05%**。这是优先排查的线索，数据本身没有证明广告质量或退款原因。

[异常溯源静态图](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/assets/scene-refunds.zh.png)

### 结构探索：第一次接触这座库，从哪开始？

> 先发现订单和退款表，查看字段、关联键与注释，再确定统计口径。

实际发现 `orders` 与 `refunds`：金额以分存储；只统计 `status = 'paid'`；一笔订单可有多条退款。先按订单汇总退款再关联，避免重复计算成交额。数据包含 **1,560 笔订单（1,500 笔已支付）与 358 条退款记录**。

[结构探索静态图](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/assets/scene-schema.zh.png) · [合成数据、查询与复现步骤](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/examples/ecommerce/README.md)

想看真实对话效果，可查看[已有 Agent 经营分析实录](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/assets/agent-analysis.jpg)：Agent 通过插件查询合成数据，再用宿主 Python / matplotlib 绘图。新场景图与该对话截图分别标识，不将重新排版的图表当成产品实录。

## 开始使用

已有 DSH 时，选择下面任一安装方式。界面方式以 **DSH 0.2.2-rc.1** 为准；Node.js 要求和已测宿主见[兼容性](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/compatibility.md#宿主与平台)。

### 安装 DSH

已经打开 DSH 的用户可跳过本节，直接选择下方任一插件安装方式。尚未安装宿主时，先安装：

```sh
npm install --global @deepseek-ai/dsh@latest
```

#### 启动 Web

```sh
dsh --profile web --host 127.0.0.1 --port 3080 --no-open
```

打开终端输出的登录链接。首次运行会初始化 `web` Profile；使用其他 Profile 时保持安装与启动的名称一致。Windows PowerShell 可使用 `npm.cmd` 和 `dsh.cmd`。`latest` 与 `next` 是不同发布频道，无需为了本插件切换频道。

### 界面安装（推荐）

1. 打开 DSH，选择侧栏的「**插件**」。
2. 点击「**添加插件**」，输入准确包名 `dsh-database`，核对来源为本仓库与 npm 包。
3. 点击「**安装**」，完成后选择「**立即启用**」；如宿主提示重启，按提示处理。
4. 侧栏出现「**数据库**」后，继续下方连接配置。

留意安装完成页显示的**版本**；与预期不同时，结合宿主安装日志核实实际版本。宿主的新版本观察期可能暂缓刚发布的版本；若检查与安装版本不同，先按宿主提示核实，不要为此盲目允许依赖脚本或放宽安装策略。

此路径不依赖插件索引。「发现」属于实验性的「自定义插件索引」，需要另行添加可信索引源；DSH 不内置索引，不保证默认搜索能找到本插件。[官方安装说明](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.2.2-rc.1/packages/client/ui-plugin-manager/README.zh.md)

### 命令行安装

先停止正在运行的 `web` Profile，再执行：

```sh
dsh plugin --profile web add dsh-database@latest --ignore-scripts
```

从 npm 安装构建好的插件，无需克隆或本地构建。CLI 更新也可使用同一命令，随后重启同一个 Profile。它与界面安装是两条可选路径，不必重复安装。

### 连接、保存与第一次提问

1. 打开「**数据库**」，填写地址、数据库名和只读账户。远程数据库建议在「高级设置」中要求 TLS；私有 CA 见 [TLS 配置](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/usage.md#tls-连接)。
2. 点击「**测试连接**」，成功后「**保存**」。测试不会自动保存，也不会开启 Agent 访问。
3. 检查下方「**授权规则**」，选择会话范围与能力并保存，再开启「**Agent 访问**」。默认会话范围是当前宿主全部会话，建议按任务收窄。
4. 在已授权会话中发送问题。首次新建成功的引导可复制提示词，不会跳转会话或自动发送。

> 使用「业务分析库」先列出可访问的表，查看相关字段，再统计订单数量，并说明统计口径。

![数据库连接配置：类型、地址、认证与高级设置](docs/assets/connection-manager.jpg)

模型需在「设置 → 模型」单独配置。连接成功不代表模型已就绪；查询结果与分析在对话中查看，调用状态与错误在「调用记录」查看。[完整使用指南](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/usage.md)

## 能力与安全

支持 **MySQL、MariaDB、PostgreSQL、SQL Server、Oracle、MongoDB**。统一管理连接，按需发现结构，按会话授权，可仅开放结构发现，并限制调用额度；诊断记录帮助定位耗时、错误与取消状态。

- **访问默认关闭。** 插件只读取数，不提供数据库写入、SQL 工作台、结果导出或 SSH 隧道。仍须使用只读数据库账户与必要的视图/权限约束；会话授权不能替代数据库权限。
- **明确选择连接安全。** Web 新建默认不要求加密，不是“优先 TLS”；各驱动语义见 [TLS 说明](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/usage.md#tls-连接)。已有连接安全设置保持不变。凭据交给 DSH credentials 服务，默认本地存储不承诺静态加密。
- **控制返回的数据。** 查询结果会进入 Agent 上下文，可能由宿主留存或发往配置的模型服务。插件调用记录不保存 SQL、参数和业务行，不代表其他环节不处理这些数据。优先在数据库端聚合；关闭访问不能撤回已返回的数据。[数据处理范围](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/usage.md#查询数据如何使用)

## 遇到问题

缺少 pnpm 时，按宿主提示安装它；CLI 可用 `npm install --global pnpm@latest`。侧栏没有「数据库」时检查安装的 Profile、启用状态及重启提示。Agent 看不到工具时检查访问开关和已保存授权；“仅结构发现”不会提供查询工具。更多见[故障排查](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/usage.md#故障排查)。

## 文档与反馈

[使用与维护](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/usage.md) · [工具参考](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/reference.md) · [兼容性与验证边界](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/compatibility.md) · [贡献指南](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/CONTRIBUTING.md) · [更新日志](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/CHANGELOG.md)

问题和建议请提交到 [GitHub Issues](https://github.com/blkpne/dsh-database/issues/new/choose)，附版本、最小复现和脱敏错误，不附凭据或业务数据。安全问题请按[安全报告指引](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/SECURITY.md)处理。

由 [blkpne](https://github.com/blkpne) 维护，采用 [MIT](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/LICENSE) 许可。
