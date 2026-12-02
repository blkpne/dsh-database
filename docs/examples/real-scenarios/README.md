# 可复现合成数据 / Reproducible synthetic data

本目录全部为合成数据，不含真实客户、业务记录或凭据。使用 PostgreSQL 17，三个 schema 位于**同一个**数据库：`debug`、`growth`、`fulfillment`。只用于新建的独立演示数据库，不要在生产数据库导入。

1. 准备一个全新的 PostgreSQL 数据库。用管理账户执行 `seed.sql`；脚本不删除或覆盖已有 schema。
2. 创建专用登录角色，只授予该数据库的 CONNECT、三个 schema 的 USAGE 及表的 SELECT。密码通过数据库管理员的安全方式设置，勿放入公开脚本。
3. 用该只读账户在 dsh-database 中测试、保存连接并授权会话。执行 `queries.sql` 核对；真实 PostgreSQL 执行结果见 `verified-results.json`。
4. 可运行 `python3 generate.py` 重新生成相同的合成记录与预期结果（`seed.sql` 和 `expected.json`），无需第三方依赖。

## 统计口径

- **支付排障**：快照 2026-11-05 12:00 UTC。D1001 已成功支付 199，但订单仍待支付；首次处理记录 `ORDER_UPDATE_TIMEOUT`，重试记录 `duplicate_skipped`。同类支付/订单不一致共 6 单、1,294；其中 5 单为 wallet / 2.8.1，另 1 单为 card / 2.8.0 的队列失败。这里只能查证事实和线索，不能据此确认代码根因。
- **活动复购**：AUTUMN26 活动窗口为 2026-10-01 00:00 至 2026-10-11 00:00 UTC，观察截止 2026-11-05 00:00 UTC。新客按**首次成功支付订单**确定；该首单处于活动窗口，按该单的 campaign_id 分组，剔除首单全额退款客户。必须拥有完整 30 天随访；复购是首单之后、30 天内的另一笔扣除截至截止时已完成退款后净额为正的支付订单。多次退款先按订单汇总。活动与非活动组各 120 人，复购分别 36/120 和 48/120；美妆两组均 20%，家居均 50%，客群品类构成不同。24 人窗口不足、10 人已有历史首购、8 人首单全额退款。比较为观察性，不能推断活动因果效果。
- **履约核查**：快照 2026-11-05 12:00 UTC。已付款严格超过 48 小时且未发货，排除预售、任何退款、挂起、取消。候选 6 单。每条明细都必须在订单分配仓库具备足够可用库存（现存−已预留），无库存记录单列未知。O2001/O2002（W1）和 O2003（W2）满足；O2004/O2006 不足，O2005 未知。快照不能保证可分配或发货，不证明延迟原因；清单供人工核查。

## English summary

All records are invented. Import only into a fresh isolated PostgreSQL 17 database. The three schemas are inside one database; this does not demonstrate cross-database federation. `generate.py` deterministically regenerates the seed and expected results. `queries.sql` and `verified-results.json` retain the independently executed checks.

Payment debugging expands from one stale order to six affected orders with two processing signatures. Retention analysis uses first paid purchase, net-positive repeat orders, refund aggregation and complete 30-day observation windows; category mix explains the aggregate gap, without causal attribution. Fulfillment checks exclude presales/refunds/holds and require sufficient available stock for every item in the assigned warehouse; missing stock is unknown, not zero. The output is a manual review list only.

## 静态阅读 / Static guide

以下为真实中文 DSH 页面关键帧，文字摘要可直接阅读，无需等待 GIF。The frames below are from the real Chinese DSH UI; each section includes an English summary. Recordings use synthetic PostgreSQL data, DSH 0.2.2-rc.1, dsh-database 0.1.5, and DeepSeek-V4.1-Flash High.

本页的长版录像保留正常播放速度，剪去等待、设置和部分技术重试。业务探索中，模型在一次结构查询被拒后继续完成了分析。

### 支付排障 Payment debugging

D1001 支付成功、订单状态仍为待支付：第一次处理记为 `ORDER_UPDATE_TIMEOUT`，第二次记为 `duplicate_skipped`。追问范围后得到：

| 支付渠道 / Channel | 版本 / Version | 成功支付 / Paid | 异常 / Affected | 异常金额 / Amount |
| ------------------ | -------------- | --------------: | --------------: | ----------------: |
| card               | 2.8.0          |              10 |               1 |               299 |
| wallet             | 2.8.0          |               6 |               0 |                 0 |
| wallet             | 2.8.1          |              20 |               5 |               995 |
| 合计 / Total       | —              |              36 |               6 |             1,294 |

Six stale orders have two processing signatures. Five show a failed update followed by a skipped duplicate; one has a queue failure. These are investigation leads, not proof of a code defect's cause.

[查看原图 / Open full-size frame](https://github.com/blkpne/dsh-database/raw/refs/heads/preview/readme-scenarios-20261117/docs/assets/demos/debug-evidence.png)

![支付异常对话关键帧：渠道与应用版本范围表](../../assets/demos/debug-evidence.png)

### 活动复购 Customer retention

首页短片从 DeepSeek Harness 完整窗口开始，在输入框中重现原始问题，再放大这次会话中的只读工具调用。条形图按会话结果绘制，下方保留原表，方便核对两组的样本数和复购人数。镜头拉远时，图表收拢到完整窗口上方，可以同时看到两组复购率和 Agent 在会话中给出的结论。较长版本还包含按首购品类的追问。

The short demo opens in the full DeepSeek Harness window with the original prompt re-entered, then zooms in on the saved session’s read-only tool calls. The bar chart was drawn for the demo using the query results. The original chat table below it shows the customer and repeat buyer counts for both groups. As the view pulls back, the chart settles above the full window so both rates stay visible alongside the agent’s conclusion. The longer edit includes the follow-up by product category. [观看较长版 / Watch the longer edit](../../assets/demos/scenario-growth.zh.mp4)

活动组与同期非活动新客各 120 人，30 天复购分别为 36 人与 48 人。首次支付、退款、随访窗口与首购品类口径见上文。

| 首购品类 / First category | 活动新客 / Campaign | 复购 / Repeat | 复购率 / Rate | 非活动新客 / Non-campaign | 复购 / Repeat | 复购率 / Rate |
| ------------------------- | ------------------: | ------------: | ------------: | ------------------------: | ------------: | ------------: |
| 美妆 / Beauty             |                  80 |            16 |           20% |                        40 |             8 |           20% |
| 家居 / Home               |                  40 |            20 |           50% |                        80 |            40 |           50% |
| 合计 / Total              |                 120 |            36 |           30% |                       120 |            48 |           40% |

The aggregate gap disappears within the fixture's categories. This observational comparison does not show that the campaign caused worse retention. In this dataset, campaign and non-campaign groups align with the two acquisition channels; it does not demonstrate an independent multi-channel attribution model.

[查看原图 / Open full-size frame](https://github.com/blkpne/dsh-database/raw/refs/heads/preview/readme-scenarios-20261117/docs/assets/demos/growth-evidence.png)

![复购探索对话关键帧：首购品类、样本量与非因果说明](../../assets/demos/growth-evidence.png)

### 履约核查 Fulfillment review

排除项应用后剩 6 单。必须按订单分配仓库检查每一条明细，不能用其他仓的库存或其中一条明细代替整单核查。

| 订单 / Order | 仓库 / Warehouse | 结果 / Result                            |
| ------------ | ---------------- | ---------------------------------------- |
| O2001、O2002 | W1               | 全部明细足够 / All items sufficient      |
| O2003        | W2               | 全部明细足够 / All items sufficient      |
| O2004        | W2               | SKU-C 不足 / Shortage                    |
| O2005        | W1               | SKU-D 无库存记录 / Unknown               |
| O2006        | W1               | SKU-A 足够但 SKU-E 不足 / One item short |

The manual review list contains O2001, O2002, and O2003. Two orders have shortages; one is unknown. Inventory is a snapshot, not a reservation, shipping action, or proven cause of delay.

[查看原图 / Open full-size frame](https://github.com/blkpne/dsh-database/raw/refs/heads/preview/readme-scenarios-20261117/docs/assets/demos/fulfillment-evidence.png)

![履约核查对话关键帧：逐明细库存与三种分类](../../assets/demos/fulfillment-evidence.png)

### 安装入口 Installation entry

GUI 路径为「插件 → 添加插件 → 输入 dsh-database → 安装」。本次实际操作停在 oracledb 安装脚本授权，未批准；随后使用 CLI `--ignore-scripts` 成功安装。两张图不是一次连续 GUI 安装的前后。

The GUI attempt stopped at script approval; approval was not granted. A separate CLI installation succeeded with `--ignore-scripts`. These images must not be read as a completed GUI flow.

[查看原图 / Open full-size frame](https://github.com/blkpne/dsh-database/raw/refs/heads/preview/readme-scenarios-20261117/docs/assets/demos/plugin-install.png)

![GUI 添加插件输入；不是成功页](../../assets/demos/plugin-install.png)

[查看原图 / Open full-size frame](https://github.com/blkpne/dsh-database/raw/refs/heads/preview/readme-scenarios-20261117/docs/assets/demos/plugin-installed.png)

![通过 CLI 安装后，插件在真实 DSH 中运行](../../assets/demos/plugin-installed.png)

### 首次连接 First connection

1. 填写合成连接 / Enter synthetic connection settings.
2. 测试成功后保存 / Test the connection, then save.
3. 确认授权并开启访问 / Review authorization and enable agent access.
4. 在授权会话提问 / Ask a question in an authorized conversation.

[查看原图 / Open full-size frame](https://github.com/blkpne/dsh-database/raw/refs/heads/preview/readme-scenarios-20261117/docs/assets/demos/first-connection-form.png)

![首次填写连接](../../assets/demos/first-connection-form.png)

[查看原图 / Open full-size frame](https://github.com/blkpne/dsh-database/raw/refs/heads/preview/readme-scenarios-20261117/docs/assets/demos/first-connection-tested.png)

![连接测试成功](../../assets/demos/first-connection-tested.png)

[查看原图 / Open full-size frame](https://github.com/blkpne/dsh-database/raw/refs/heads/preview/readme-scenarios-20261117/docs/assets/demos/first-connection-enabled.png)

![保存后开启 Agent 访问](../../assets/demos/first-connection-enabled.png)

[查看原图 / Open full-size frame](https://github.com/blkpne/dsh-database/raw/refs/heads/preview/readme-scenarios-20261117/docs/assets/demos/first-use-response.png)

![首次提问的真实已保存回答](../../assets/demos/first-use-response.png)

首次连接动画的最后 12 秒是在真实页面重新打开同一已保存回答，已在画面标注；未重新生成答案。The final 12 seconds of the onboarding clip replay the same saved response, not a newly generated answer. GUI plugin installation is not part of that clip.
