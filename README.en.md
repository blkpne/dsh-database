# dsh-database

[中文](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/README.md) · [npm](https://www.npmjs.com/package/dsh-database)

Let [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) agents explore database schemas and answer business questions through authorized, read-only queries.

[Scenarios](#scenarios) · [Quick start](#quick-start) · [Capabilities and safety](#capabilities-and-safety) · [Documentation and feedback](#documentation-and-feedback)

## Scenarios

Three questions, one synthetic PostgreSQL dataset. These are real results from the plugin’s schema inspection and read-only queries.

![Three rotating scenarios: business overview, refund investigation, and schema discovery; static results and a text index follow below](docs/assets/scenarios.en.gif)

The animation is **a presentation of actual query results, not a UI recording or a new agent conversation**. The plugin retrieves data; the agent and host tools analyze and chart it. There is no charting workbench in this plugin. Read every finding in the text below without waiting for the animation. For the static images and reproduction steps, [read the non-animated version (Chinese)](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/examples/ecommerce/README.md).

Calculation basis: amounts are grouped by the order payment month. Net revenue means gross sales minus refunds linked to those orders, not refunds occurring in that calendar month.

### Business overview: is revenue keeping up with orders?

> Summarize paid orders, gross revenue, and refunds by month. Compare net revenue growth.

January–March orders rise **400 → 500 → 600**, while net revenue rises **CNY 95,000 → 118,750 → 132,000**. March orders grow 20% month over month; net revenue grows only 11.16%.

[Static business overview](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/assets/scene-overview.en.png)

### Investigate an anomaly: where are refunds concentrated?

> Break down refunds by month and channel. Separate observed facts from possible causes.

Orders paid in February have a **5% refund rate**, versus **12% for March orders**. Paid ads account for **CNY 16,000, or 88.89% of refunds linked to March orders**, with a channel refund rate of **19.05%**. This identifies a place to investigate; it does not establish why customers requested refunds.

[Static refund investigation](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/assets/scene-refunds.en.png)

### Explore an unfamiliar database: which tables should I use?

> Discover orders and refunds, inspect their fields, keys, and comments, then define the calculation.

Inspection reveals `orders` and `refunds`: money is stored in cents; only `status = 'paid'` counts; an order can have several refunds. Aggregate refunds per order before joining to avoid double-counting revenue. The fixture contains **1,560 orders (1,500 paid) and 358 refund records**.

[Static schema discovery](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/assets/scene-schema.en.png) · [Dataset, queries, and reproduction guide](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/examples/ecommerce/README.md)

For the actual conversation experience, see the [existing agent conversation screenshot](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/assets/agent-analysis.jpg): the agent queries synthetic data through the plugin and charts it using the host's Python / matplotlib tools. The conversation screenshot and the newly arranged result graphics are labeled separately.

## Quick start

Already using DSH? Choose either installation path below. The GUI instructions target **DSH 0.2.2-rc.1**. See [compatibility](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/compatibility.md#宿主与平台) for Node.js requirements and tested host versions.

### Install DSH

If DSH is already open, skip this section and choose either plugin installation path below. Otherwise, install the host first:

```sh
npm install --global @deepseek-ai/dsh@latest
```

#### Start DSH Web

```sh
dsh --profile web --host 127.0.0.1 --port 3080 --no-open
```

Open the login link printed in the terminal. DSH initializes the `web` Profile on first use. Keep the Profile name consistent between installation and startup. On Windows PowerShell, use `npm.cmd` and `dsh.cmd` if needed. `latest` and `next` are separate release channels; this plugin does not require switching channels.

### Install through the UI (recommended)

1. Open **插件** (Plugins) in the DSH sidebar.
2. Select **添加插件** (Add plugin), enter the exact package name `dsh-database`, and check its repository and npm source.
3. Select **安装** (Install), then **立即启用** (Enable now). Follow any host restart prompt.
4. Once **数据库** (Database) appears in the sidebar, continue with connection setup below.

Review the **version shown** on the completion screen. If it differs from expectations, use the host’s installation log to verify the actual version. The host’s release-age policy may delay a newly published version. If inspection and installation report different versions, follow the host’s guidance; do not blindly approve dependency scripts or weaken installation policy.

This path does not require a plugin index. **发现** (Discover) belongs to the experimental custom plugin index feature and needs a trusted index source. DSH ships with no default index, so a fresh installation is not guaranteed to find this package through search. [Official installation guide](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.2.2-rc.1/packages/client/ui-plugin-manager/README.md)

### Install through the CLI

Stop the running `web` Profile first:

```sh
dsh plugin --profile web add dsh-database@latest --ignore-scripts
```

This installs the built package from npm; no repository clone or local build is needed. The same CLI command updates the plugin. Restart the same Profile afterward. GUI and CLI installation are alternatives, not two required steps.

### Connect, save, and ask your first question

1. Open **数据库** (Database). Enter the address, database, and a read-only account. For remote services, require TLS under Advanced settings; see [private CA configuration](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/usage.md#tls-连接).
2. Select **测试连接** (Test connection), then **保存** (Save). Testing does not save settings or enable agent access.
3. Review **授权规则** (Authorization rules), save the session scope and capabilities, then enable **Agent 访问** (Agent access). The default scope is all sessions in this host; narrow it to the task when appropriate.
4. Send a question in an authorized conversation. The optional first-save guide copies a starter prompt without switching conversations or sending it.

> Use “Business analytics” to discover accessible tables and inspect the relevant columns. Count the orders and explain which records are included.

![Database connection settings: engine, address, authentication, and advanced settings](docs/assets/connection-manager.jpg)

Configure the model separately under **设置 → 模型** (Settings → Models). A successful database test does not verify model readiness. Results and analysis appear in the conversation; **调用记录** (Call records) shows status and errors. [Full usage guide](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/usage.md)

## Capabilities and safety

Supports **MySQL, MariaDB, PostgreSQL, SQL Server, Oracle, and MongoDB**. Manage connections, discover schemas on demand, authorize selected sessions, allow schema-only access, set call limits, and diagnose duration, errors, and cancellation.

- **Agent access starts disabled.** The plugin provides read-only data access, not database writes, a SQL workbench, result export, or SSH tunnels. Use read-only database accounts and appropriate views or permissions. Session authorization does not replace database permissions.
- **Choose connection security explicitly.** New Web connections do not require encryption by default; this is not a prefer-TLS mode. See the [per-driver TLS behavior](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/usage.md#tls-连接). Existing settings are preserved. Credentials use DSH's credentials service; its default local storage does not promise encryption at rest.
- **Limit returned data.** Query results enter the agent context and may be retained by the host or sent to the configured model service. Plugin call records omit SQL, parameters, and business rows, but other layers can still process that data. Prefer database-side aggregation. Disabling access cannot retract earlier results. [Data handling details](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/usage.md#查询数据如何使用)

## Troubleshooting

If pnpm is missing, follow the host's prompt; the CLI option is `npm install --global pnpm@latest`. If Database is absent, check the active Profile, enabled state, and restart prompt. If the agent cannot see tools, check access and saved authorization; schema-only mode does not expose queries. See [troubleshooting](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/usage.md#故障排查).

## Documentation and feedback

The detailed guides are currently in Chinese.

[Usage and maintenance](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/usage.md) · [Tool reference](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/reference.md) · [Compatibility and coverage](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/compatibility.md) · [Contributing](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/CONTRIBUTING.md) · [Changelog](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/CHANGELOG.md)

Report issues and requests through [GitHub Issues](https://github.com/blkpne/dsh-database/issues/new/choose), with versions, a minimal reproduction, and redacted errors. Do not attach credentials or business data. Follow the [security reporting guide](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/SECURITY.md) for vulnerabilities.

Maintained by [blkpne](https://github.com/blkpne). Licensed under [MIT](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/LICENSE).
