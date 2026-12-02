# dsh-database

[English](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/README.en.md) · [npm](https://www.npmjs.com/package/dsh-database)

在 DeepSeek Harness（DSH）对话里用自然语言查数据库。Agent 可以查看已授权连接的表或集合结构，运行只读查询。你可以根据结果继续追问。

![Agent 调用 dsh-database 查询订单和退款。用户请它把结果画成图，Agent 在回复中展示了两组新客的复购率对比图。镜头从图表拉回完整的 DeepSeek Harness 对话窗口。](docs/assets/scenarios.zh.gif)

在这组 PostgreSQL 合成订单中，活动新客的 30 天复购率为 30%（36/120），同期非活动新客为 40%（48/120）。演示重现了原始提问，回放了实际的只读查询，并展示 Agent 应用户追问生成的图表。[示例数据与 SQL](https://github.com/blkpne/dsh-database/tree/preview/readme-scenarios-20261117/docs/examples/real-scenarios)

支持 **MySQL、MariaDB、PostgreSQL、SQL Server、Oracle 和 MongoDB**。

## 开始使用

首次使用 DSH，可[下载桌面端](https://www.deepseek.com/harness/)，或在符合宿主要求的 Node.js 环境中运行 `npx @deepseek-ai/dsh web`。打开 DSH 后，在「设置 → 模型」中配置模型，并准备好数据库的只读账户。[版本与兼容性](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/compatibility.md#宿主与平台)

1. **安装插件。** 在 DSH 侧栏打开「插件 → 添加插件」，输入 `dsh-database`。核对来源后点击「安装」，完成后选择「立即启用」，按提示重启。
2. **连接数据库。** 打开「数据库 → 新建连接」，为连接命名，填写地址和只读账户，点击「测试连接」。远程连接可在「高级设置」中要求 TLS。
3. **授权会话。** 在「授权规则」中选择允许的会话和能力，保存连接，再开启「Agent 访问」。新连接默认关闭访问，默认授权范围是当前宿主的全部会话。
4. **问第一个问题。** 在获准的会话中发送下面的问题，把连接名换成自己的。看到结构后，便可以用实际表名或集合名继续提问。

> 「订单库」里有哪些表或集合？先列出名称就好。

### 命令行安装（可选）

使用 Web 的 `web` Profile 时，也可以从命令行安装插件。需要 `dsh` 和 `pnpm`，缺少时可运行 `npm install --global @deepseek-ai/dsh@latest pnpm@latest`。停止该 Profile 后，用下面两条命令安装并重新启动。

```sh
dsh plugin --profile web add dsh-database@latest --ignore-scripts
dsh --profile web --host 127.0.0.1 --port 3080 --no-open
```

打开终端输出的登录链接，按上面的步骤连接并授权。使用自定义 Profile 时，两条命令使用同一名称。Windows PowerShell 可使用 `npm.cmd` 和 `dsh.cmd`。

## 数据访问

- **可见范围。** 数据库账户和视图决定可读的表、字段与记录。每个连接可只开放结构发现（`inspect`），也可允许只读查询（`query`）。
- **查询结果。** 查询默认最多返回 500 行，另有结果大小、超时和调用额度限制。结果会进入对话，可能由 DSH 留存或发送给所选模型服务。[工具与限制](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/reference.md#结果格式与大小限制)
- **连接与凭据。** 密码由 DSH 凭据服务管理。Web 新建连接默认不强制 TLS，本地默认凭据存储也不保证静态加密。[TLS 设置](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/usage.md#tls-连接) · [密码存储](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/usage.md#密码如何保存)

## 示例与文档

- [支付排障](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/examples/real-scenarios/README.md#支付排障-payment-debugging) · 从一笔支付成功但状态未更新的订单，查到还有哪些订单受影响。
- [履约核查](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/examples/real-scenarios/README.md#履约核查-fulfillment-review) · 在逾期未发货的订单中，找出分配仓库存足够、需要跟进的订单。
- [使用指南](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/usage.md) · 连接配置、调用记录、故障排查、更新与卸载。

[贡献指南](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/CONTRIBUTING.md) · [更新日志](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/CHANGELOG.md) · [问题反馈](https://github.com/blkpne/dsh-database/issues/new/choose) · [安全报告](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/SECURITY.md) · [MIT 许可](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/LICENSE)
