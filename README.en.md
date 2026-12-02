# dsh-database

[中文](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/README.md) · [npm](https://www.npmjs.com/package/dsh-database)

Ask questions about your database in DeepSeek Harness (DSH). In an authorized conversation, the agent can inspect tables or collections, run read-only queries, and answer follow-up questions using the results.

![The agent queries orders and refunds with dsh-database. When the user asks for a chart, the agent includes the repeat purchase comparison in its reply. The camera pulls back from the chart to show the full DeepSeek Harness chat.](docs/assets/scenarios.en.gif)

In this synthetic PostgreSQL dataset, 36 of 120 new campaign customers (30%) bought again within 30 days, compared with 48 of 120 other new customers (40%) from the same period. The demo recreates the original prompt, replays the read-only queries, and shows the chart the agent generated in response to a follow-up. [Sample data and SQL](https://github.com/blkpne/dsh-database/tree/preview/readme-scenarios-20261117/docs/examples/real-scenarios).

Supports **MySQL, MariaDB, PostgreSQL, SQL Server, Oracle, and MongoDB**.

## Quick start

If you're new to DSH, [download the desktop app](https://www.deepseek.com/en/harness/) or run `npx @deepseek-ai/dsh web` with a supported Node.js version. Open DSH, configure a model under **Settings → Models**, and have a read-only database account ready. [Version requirements and tested hosts](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/compatibility.md#宿主与平台).

1. **Install the plugin.** Open **Plugins → Add plugin** in DSH. Enter `dsh-database`, check the source, and select **Install → Enable now**. Restart if prompted.
2. **Connect a database.** Open **Database → 新建连接** (new connection). Enter a name, address, and read-only account. Select **测试连接** (test connection). For remote databases, you can require TLS in advanced settings.
3. **Authorize a session.** Under **授权规则** (authorization rules), choose which sessions and operations to allow. Save, then enable **Agent 访问** (agent access). Access starts disabled. By default, enabling it grants access to all sessions on this host.
4. **Ask your first question.** In an authorized conversation, replace `Orders` below with your connection name. Use the table or collection names in your next question.

> What tables or collections are in Orders? Just list their names.

### Install through the CLI (optional)

To install into the `web` Profile, stop it first. If `dsh` or `pnpm` is missing, install them with `npm install --global @deepseek-ai/dsh@latest pnpm@latest`.

```sh
dsh plugin --profile web add dsh-database@latest --ignore-scripts
dsh --profile web --host 127.0.0.1 --port 3080 --no-open
```

Open the login link printed in the terminal, then connect and authorize the database. For custom Profiles, use the same name in both commands. In Windows PowerShell, use `npm.cmd` and `dsh.cmd` if needed.

## Data access

- **What the agent can read.** Database grants and views determine which tables, columns, and records are visible. Each connection can allow schema discovery alone (`inspect`) or include read-only queries (`query`).
- **Query results.** Queries return up to 500 rows by default. Result size limits, timeouts, and call quotas also apply. Results enter the conversation and may be retained by DSH or sent to your configured model service. [Tool reference and limits](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/reference.md#结果格式与大小限制).
- **Connections and credentials.** DSH manages database passwords. For new Web connections, TLS is optional by default. The default local credential store does not guarantee encryption at rest. [TLS settings](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/usage.md#tls-连接) · [Password storage](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/usage.md#密码如何保存).

## Examples and guides

- [Payment debugging](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/examples/real-scenarios/README.md#支付排障-payment-debugging) · Start with a paid order still marked pending and find other orders with the same symptom.
- [Fulfillment review](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/examples/real-scenarios/README.md#履约核查-fulfillment-review) · Find overdue orders that still have enough stock in their assigned warehouse.
- [Usage guide (Chinese)](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/docs/usage.md) · Connection settings, call history, troubleshooting, updates, and removal.

[Contributing](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/CONTRIBUTING.md) · [Changelog](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/CHANGELOG.md) · [Report an issue](https://github.com/blkpne/dsh-database/issues/new/choose) · [Report a vulnerability](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/SECURITY.md) · [MIT license](https://github.com/blkpne/dsh-database/blob/preview/readme-scenarios-20261117/LICENSE)
