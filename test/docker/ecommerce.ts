import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { QueryRunner } from '../../src/query.js';
import { config, withSql } from './fixtures.js';
import type { Instance } from './lifecycle.js';

// Execute the public example files against a disposable PostgreSQL container.
export async function exerciseEcommerceExample(instance: Instance) {
  if (instance.engine !== 'postgresql') return;
  console.log('  postgresql: public ecommerce example, four reference queries and read-only role');
  const example = new URL('../../docs/examples/ecommerce/', import.meta.url);
  const seed = readFileSync(new URL('seed.sql', example), 'utf8');
  const queries = readFileSync(new URL('queries.sql', example), 'utf8')
    .split(';')
    .filter((sql) => sql.trim());
  assert.equal(queries.length, 4, 'Every public ecommerce query must have a result assertion');
  const guide = readFileSync(new URL('README.md', example), 'utf8');
  const sqlBlocks = [...guide.matchAll(/```sql\n([\s\S]*?)```/g)].map((match) => match[1]!);
  const createRole = sqlBlocks.find((sql) => sql.startsWith('CREATE ROLE '))!;
  const grants = sqlBlocks.find((sql) => sql.startsWith('GRANT CONNECT '))!;
  assert.equal(createRole.trim(), 'CREATE ROLE dsh_example_reader LOGIN;');
  await withSql(instance, true, async ({ sql }) => {
    await sql('CREATE DATABASE dsh_database_example');
  });
  await withSql(
    instance,
    true,
    async ({ sql }) => {
      await sql(seed);
      await sql(createRole);
      await sql(grants);
      // The test harness generates this password; no user credential is read or emitted.
      assert.match(instance.password, /^[A-Za-z0-9_]+$/);
      await sql(`ALTER ROLE dsh_example_reader PASSWORD '${instance.password}'`);
      assert.deepEqual(await sql('SELECT COUNT(*) FROM public.orders'), [['1560']]);
      assert.deepEqual(await sql('SELECT COUNT(*) FROM public.refunds'), [['358']]);
      await assert.rejects(sql(seed), { code: '42P07' });
      await sql('ROLLBACK');
      assert.deepEqual(await sql('SELECT COUNT(*) FROM public.orders'), [['1560']]);
      await sql('SET ROLE dsh_example_reader');
      await assert.rejects(sql('DELETE FROM public.orders'), { code: '42501' });
      await assert.rejects(sql('CREATE TABLE public.should_not_exist (id integer)'), {
        code: '42501',
      });
    },
    'dsh_database_example',
  );
  const runner = new QueryRunner(
    {
      ...config(instance),
      database: 'dsh_database_example',
      user: 'dsh_example_reader',
      maxRows: 100,
    },
    async () => instance.password,
  );
  try {
    const monthly = await runner.query(queries[0]!);
    assert.deepEqual(monthly.columns, [
      'month',
      'paid_orders',
      'gross',
      'refunds',
      'net',
      'refund_rate_pct',
    ]);
    assert.equal(monthly.rowCount, 3);
    assert.equal(monthly.readOnly, true);
    assert.equal(monthly.truncated, false);
    assert.deepEqual(
      monthly.rows.map(([month, ...metrics]) => [month, ...metrics.map(Number)]),
      [
        ['2026-01', 400, 100000, 5000, 95000, 5],
        ['2026-02', 500, 125000, 6250, 118750, 5],
        ['2026-03', 600, 150000, 18000, 132000, 12],
      ],
    );
    const channels = await runner.query(queries[1]!);
    assert.deepEqual(channels.columns, ['channel', 'refund_rate_pct']);
    assert.equal(channels.rowCount, 3);
    assert.equal(channels.readOnly, true);
    assert.equal(channels.truncated, false);
    assert.deepEqual(
      channels.rows.map(([channel, rate]) => [channel, Number(rate)]),
      [
        ['付费广告', 12.75],
        ['老客复购', 3.69],
        ['自然搜索', 2.5],
      ],
    );
    const monthlyChannels = await runner.query(queries[2]!);
    assert.deepEqual(monthlyChannels.columns, [
      'month',
      'channel',
      'paid_orders',
      'gross',
      'refunds',
      'refund_rate_pct',
    ]);
    assert.equal(monthlyChannels.rowCount, 9);
    assert.equal(monthlyChannels.truncated, false);
    assert.equal(monthlyChannels.readOnly, true);
    // Compare every month/channel independently of the database's text collation.
    const byMonthAndChannel = new Map(
      monthlyChannels.rows.map(([month, channel, ...metrics]) => [
        `${month}:${channel}`,
        metrics.map(Number),
      ]),
    );
    assert.deepEqual(
      byMonthAndChannel,
      new Map([
        ['2026-01:付费广告', [150, 45000, 3600, 8]],
        ['2026-01:老客复购', [50, 15000, 400, 2.67]],
        ['2026-01:自然搜索', [200, 40000, 1000, 2.5]],
        ['2026-02:付费广告', [200, 60000, 4500, 7.5]],
        ['2026-02:老客复购', [50, 15000, 500, 3.33]],
        ['2026-02:自然搜索', [250, 50000, 1250, 2.5]],
        ['2026-03:付费广告', [280, 84000, 16000, 19.05]],
        ['2026-03:老客复购', [50, 12000, 650, 5.42]],
        ['2026-03:自然搜索', [270, 54000, 1350, 2.5]],
      ]),
    );
    const marchRefunds = [...byMonthAndChannel]
      .filter(([key]) => key.startsWith('2026-03:'))
      .reduce((sum, [, metrics]) => sum + metrics[2]!, 0);
    const paidAdsRefunds = byMonthAndChannel.get('2026-03:付费广告')![2]!;
    assert.equal(marchRefunds, 18000);
    assert.equal(Number(((100 * paidAdsRefunds) / marchRefunds).toFixed(2)), 88.89);

    const counts = await runner.query(queries[3]!);
    assert.deepEqual(counts.columns, [
      'all_orders',
      'paid_orders',
      'refund_rows',
      'refunded_orders',
    ]);
    assert.equal(counts.rowCount, 1);
    assert.equal(counts.truncated, false);
    assert.equal(counts.readOnly, true);
    assert.deepEqual(
      counts.rows.map((row) => row.map(Number)),
      [[1560, 1500, 358, 179]],
    );
  } finally {
    await runner.close();
  }
  console.log('[postgresql] Public ecommerce example, read-only role and repeat-run guard PASS');
}
