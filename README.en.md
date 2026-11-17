# dsh-database

[中文](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/README.md) · [npm](https://www.npmjs.com/package/dsh-database)

Let [DeepSeek Harness](https://www.deepseek.com/en/harness/) query authorized databases in plain language. Start with a question, follow the evidence, and keep exploring.

[Scenarios](#scenarios) · [Quick start](#quick-start) · [Capabilities and safety](#capabilities-and-safety) · [Documentation and feedback](#documentation-and-feedback)

## Scenarios

Real DSH conversations with synthetic PostgreSQL data (**Chinese UI**). English summaries below.

[Read the static guide and full-size frames](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/examples/real-scenarios/README.md). GIFs provide an overview; on a phone, open the original frames or download an MP4 to pause and read.

### Debugging: payment succeeded—why hasn't the order updated?

Start with order D1001, inspect payment and processing records, then ask: **How many other orders are affected, and do they share the same failure?**

The conversation finds six inconsistent orders totaling 1,294 and separates two processing signatures. These records narrow the investigation; they do not prove a code-level root cause.

[Static findings and key frame](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/examples/real-scenarios/README.md#支付排障-payment-debugging) · [Download MP4](https://github.com/blkpne/dsh-database/raw/refs/heads/preview/readme-scenarios-20261117/docs/assets/demos/scenario-debug.zh.mp4)

![Payment debugging: investigate one order, then follow up on affected orders and processing evidence; Chinese DSH UI](docs/assets/demos/scenario-debug.zh.gif)

### Business exploration: do customers acquired during a promotion come back?

Define new customers and a complete 30-day observation window, then ask: **Does the gap between campaign and non-campaign customers remain within each first-purchase category?**

Each group has 120 customers, with repeat-purchase rates of 30% and 40%. Within categories, both groups reach 20% for beauty and 50% for home. Customer mix affects the aggregate comparison; this does not establish the campaign's causal effect.

[Static findings and calculation basis](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/examples/real-scenarios/README.md#活动复购-customer-retention) · [Download MP4](https://github.com/blkpne/dsh-database/raw/refs/heads/preview/readme-scenarios-20261117/docs/assets/demos/scenario-growth.zh.mp4)

![Retention analysis: define campaign customers and the 30-day window, then compare purchase categories; Chinese DSH UI](docs/assets/demos/scenario-growth.zh.gif)

### Operations: which orders are late to ship despite available stock?

Find paid orders unshipped after 48 hours, excluding preorders, refunds, and holds. Then ask: **Does available stock at the assigned warehouse cover every item in each order?**

Of six candidates, three have sufficient stock, two have shortages, and one has missing inventory data. This is a manual review list: a stock snapshot neither proves the delay's cause nor guarantees immediate shipment.

[Static review list and key frame](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/examples/real-scenarios/README.md#履约核查-fulfillment-review) · [Download MP4](https://github.com/blkpne/dsh-database/raw/refs/heads/preview/readme-scenarios-20261117/docs/assets/demos/scenario-fulfillment.zh.mp4)

![Fulfillment review: find overdue orders and check every item against available stock in its assigned warehouse; Chinese DSH UI](docs/assets/demos/scenario-fulfillment.zh.gif)

Prefer no animation? Read the summaries above or the [static guide, dataset, and queries](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/examples/real-scenarios/README.md), with English summaries. Recorded with DSH 0.2.2-rc.1, plugin 0.1.5, and DeepSeek-V4.1-Flash High. All three schemas are in one database. Clips retain normal speed with waits and some technical retries removed. The plugin retrieves data; the agent and host tools analyze and present it.

## Quick start

Open DSH, choose one plugin installation path, then connect and authorize a database. You need a reachable database, a read-only account, and a model configured in DSH.

### Install DSH

Download the desktop app from the [DSH website](https://www.deepseek.com/en/harness/) for macOS (Apple silicon) or Windows (64-bit). Already using DSH? Continue to plugin installation below.

#### Start DSH Web

Alternatively, install Node.js and use the website's Web startup command:

```sh
npx @deepseek-ai/dsh web
```

Open the address shown in the terminal and follow the host's setup prompts. See [compatibility](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/compatibility.md#宿主与平台) for Node.js requirements and tested hosts.

### Install through the UI (recommended)

1. Open **Plugins → Add plugin** in the DSH sidebar.
2. Enter `dsh-database`, check the package name and source, then select **Install**.
3. Select **Enable now** when installation finishes. Follow any host restart prompt.

![Add plugin input form showing dsh-database before installation; Chinese DSH UI](docs/assets/demos/plugin-install.png)

In this recording, GUI installation stopped at the `oracledb` script-approval step; approval was not granted. The CLI path below succeeded separately with `--ignore-scripts`. [View the actual state after CLI installation](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/assets/demos/plugin-installed.png). The image above shows GUI input, not a completed GUI installation.

These instructions target DSH 0.2.2-rc.1 and do not require a plugin index. **Discover** needs the experimental custom index feature and a trusted source; a fresh installation may not find this plugin through search. [Official installation guide](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.2.2-rc.1/packages/client/ui-plugin-manager/README.md)

### Install through the CLI (optional)

These commands target the Web `web` Profile and are an alternative to GUI installation. If `dsh` is unavailable, first run `npm install --global @deepseek-ai/dsh@latest`.

Stop the running `web` Profile, then install the plugin and restart that same Profile:

```sh
dsh plugin --profile web add dsh-database@latest --ignore-scripts
dsh --profile web --host 127.0.0.1 --port 3080 --no-open
```

Open the login link printed in the terminal. Keep any custom Profile name and startup options consistent. Windows PowerShell users can use `npm.cmd` / `dsh.cmd`.

### Connect, save, and ask your first question

1. Open **Database** in the sidebar. Enter the address, database, and read-only account. For remote services, require TLS under Advanced settings.
2. Select **Test connection**, then **Save**. Testing neither saves the configuration nor enables agent access.
3. Review **Authorization rules**, save the session scope and capabilities, then enable **Agent access**. The default scope is all sessions in this host; narrow it to the task when appropriate.
4. Ask a question in an authorized conversation. The first-save guide can copy a starter prompt; you choose where to send it.

> Use “Business analytics” to inspect accessible tables and relevant columns, then count the orders and explain which records are included.

[Watch the first-connection GIF](https://github.com/blkpne/dsh-database/raw/refs/heads/preview/readme-scenarios-20261117/docs/assets/demos/first-connection.zh.gif) · [Download MP4](https://github.com/blkpne/dsh-database/raw/refs/heads/preview/readme-scenarios-20261117/docs/assets/demos/first-connection.zh.mp4) · [Static setup steps](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/examples/real-scenarios/README.md#首次连接-first-connection)

![Real first-connection form, Chinese DSH UI](docs/assets/demos/first-connection-form.png)

The final 12 seconds of the onboarding clip replay the same saved answer, as labeled in the footage; the answer was not regenerated.

Configure the model separately under **Settings → Models**. A successful database test does not verify model readiness. See the [usage guide](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/usage.md) for connection fields, private CAs, and detailed steps.

## Capabilities and safety

Supports **MySQL, MariaDB, PostgreSQL, SQL Server, Oracle, and MongoDB**. Manage connections, discover schemas, run read-only queries, authorize sessions, set call limits, and inspect diagnostics.

- **Agent access starts disabled.** You can allow schema discovery alone. Use read-only database accounts and database permissions as well. The plugin provides neither database writes nor a charting workbench.
- **Choose TLS for your environment.** New Web connections do not require encryption by default; this is not a prefer-TLS mode. Existing settings are preserved. [Driver behavior and certificates](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/usage.md#tls-连接)
- **Limit the data returned.** Results enter the agent context and may be retained by the host or sent to your configured model service. DSH manages credentials; default local storage does not promise encryption at rest. [Data and credential handling](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/usage.md#查询数据如何使用)

## Troubleshooting

If Database is absent, check the installed Profile, enabled state, and restart prompt. If the agent cannot see tools, check access and saved authorization. For missing pnpm, follow the host's prompt; the CLI option is `npm install --global pnpm@latest`. [Version, installation, and connection troubleshooting](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/usage.md#故障排查)

## Documentation and feedback

The detailed guides are currently in Chinese.

[Usage guide](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/usage.md) · [Tool reference](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/reference.md) · [Compatibility](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/compatibility.md) · [Contributing](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/CONTRIBUTING.md) · [Changelog](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/CHANGELOG.md)

Report issues or suggestions through [GitHub Issues](https://github.com/blkpne/dsh-database/issues/new/choose), with versions, reproduction steps, and redacted errors. Use the [security reporting instructions](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/SECURITY.md) for vulnerabilities.

[MIT](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/LICENSE) · Maintained by [blkpne](https://github.com/blkpne)
