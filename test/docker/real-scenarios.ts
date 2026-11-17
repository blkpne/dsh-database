import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { QueryRunner } from '../../src/query.js';
import { config, withSql } from './fixtures.js';
import type { Instance } from './lifecycle.js';

// Public recordings have a reproducible fixture; exercise every published query through the plugin.
export async function exerciseRealScenarios(instance: Instance) {
  if (instance.engine !== 'postgresql') return;
  console.log('  postgresql: public conversation scenarios, six queries and read-only role');
  const root = new URL('../../docs/examples/real-scenarios/', import.meta.url);
  const seed = readFileSync(new URL('seed.sql', root), 'utf8');
  const queries = readFileSync(new URL('queries.sql', root), 'utf8')
    .split(';')
    .filter((sql) => sql.trim())
    .map((block) => {
      const match = /^\s*-- (\w+)\s*\n([\s\S]+)$/.exec(block);
      assert(match, 'Each public scenario query needs a unique case name');
      return { name: match[1]!, sql: match[2]!.trim() };
    });
  const verified = JSON.parse(readFileSync(new URL('verified-results.json', root), 'utf8')) as {
    results: { name: string; sql: string; rows: Record<string, unknown>[] }[];
  };
  const expectedNames = [
    'debug_single',
    'debug_scope',
    'growth_cohorts',
    'growth_category',
    'fulfillment_candidates',
    'fulfillment_action_list',
  ];
  assert.deepEqual(
    queries.map((query) => query.name),
    expectedNames,
  );
  assert.deepEqual(
    verified.results.map((result) => result.name),
    expectedNames,
  );
  const normalizeSql = (sql: string) => sql.trim().replace(/\s+/g, ' ');
  for (const [index, query] of queries.entries())
    assert.equal(normalizeSql(query.sql), normalizeSql(verified.results[index]!.sql));

  await withSql(instance, true, async ({ sql }) => {
    await sql('CREATE DATABASE dsh_conversation_example');
  });
  await withSql(
    instance,
    true,
    async ({ sql }) => {
      await sql(seed);
      await assert.rejects(sql(seed), { code: '42P06' });
      await sql('ROLLBACK');
      assert.deepEqual(await sql('SELECT COUNT(*) FROM debug.orders'), [['40']]);
      assert.deepEqual(await sql('SELECT COUNT(*) FROM growth.customers'), [['282']]);
      assert.deepEqual(await sql('SELECT COUNT(*) FROM fulfillment.orders'), [['12']]);
      await sql('CREATE ROLE dsh_scenario_reader LOGIN');
      assert.match(instance.password, /^[A-Za-z0-9_]+$/);
      await sql(`ALTER ROLE dsh_scenario_reader PASSWORD '${instance.password}'`);
      await sql('GRANT CONNECT ON DATABASE dsh_conversation_example TO dsh_scenario_reader');
      await sql('GRANT USAGE ON SCHEMA debug, growth, fulfillment TO dsh_scenario_reader');
      await sql(
        'GRANT SELECT ON ALL TABLES IN SCHEMA debug, growth, fulfillment TO dsh_scenario_reader',
      );
      await sql('SET ROLE dsh_scenario_reader');
      for (const schema of ['debug', 'growth', 'fulfillment'])
        await assert.rejects(sql(`DELETE FROM ${schema}.orders`), { code: '42501' });
      await assert.rejects(sql('CREATE TABLE debug.should_not_exist (id integer)'), {
        code: '42501',
      });
    },
    'dsh_conversation_example',
  );

  const runner = new QueryRunner(
    {
      ...config(instance),
      database: 'dsh_conversation_example',
      user: 'dsh_scenario_reader',
      maxRows: 100,
    },
    async () => instance.password,
  );
  try {
    const actual = new Map<string, Record<string, unknown>[]>();
    for (const [index, query] of queries.entries()) {
      const expected = verified.results[index]!;
      const result = await runner.query(query.sql, instance.signal);
      assert.deepEqual(result.columns, Object.keys(expected.rows[0]!), query.name);
      assert.equal(result.rowCount, expected.rows.length, query.name);
      assert.equal(result.readOnly, true, query.name);
      assert.equal(result.truncated, false, query.name);
      const rows = result.rows.map((row) =>
        Object.fromEntries(result.columns.map((column, i) => [column, row[i]])),
      );
      // Text collation can differ across PostgreSQL images; compare complete row sets.
      const sorted = (values: Record<string, unknown>[]) =>
        values.map((row) => JSON.stringify(row)).sort();
      assert.deepEqual(sorted(rows), sorted(expected.rows), query.name);
      actual.set(query.name, rows);
    }

    const scope = actual.get('debug_scope')!;
    assert.equal(
      scope.reduce((n, row) => n + Number(row.succeeded), 0),
      36,
    );
    assert.equal(
      scope.reduce((n, row) => n + Number(row.anomalies), 0),
      6,
    );
    assert.equal(
      scope.reduce((n, row) => n + Number(row.anomaly_amount), 0),
      1294,
    );
    assert.deepEqual(
      actual.get('debug_single')!.map((row) => [row.attempt, row.result, row.error_code]),
      [
        [1, 'update_failed', 'ORDER_UPDATE_TIMEOUT'],
        [2, 'duplicate_skipped', null],
      ],
    );
    assert.deepEqual(
      actual
        .get('growth_cohorts')!
        .map((row) => [row.cohort, row.customers, Number(row.repeaters) / Number(row.customers)]),
      [
        ['campaign', 120, 0.3],
        ['organic', 120, 0.4],
      ],
    );
    for (const row of actual.get('growth_category')!)
      assert.equal(
        Number(row.repeaters) / Number(row.customers),
        row.primary_category === '美妆' ? 0.2 : 0.5,
      );
    const candidates = actual.get('fulfillment_candidates')!;
    assert.deepEqual(
      candidates.filter((row) => row.known && row.sufficient).map((row) => row.order_id),
      ['O2001', 'O2002', 'O2003'],
    );
    assert.deepEqual(
      candidates.filter((row) => row.known && !row.sufficient).map((row) => row.order_id),
      ['O2004', 'O2006'],
    );
    assert.deepEqual(
      candidates.filter((row) => !row.known).map((row) => row.order_id),
      ['O2005'],
    );
    assert.deepEqual(
      actual
        .get('fulfillment_action_list')!
        .map((row) => [row.order_id, row.quantity, row.available]),
      [
        ['O2001', 2, 20],
        ['O2002', 3, 20],
        ['O2003', 4, 10],
      ],
    );
  } finally {
    await runner.close();
  }
  console.log(
    '[postgresql] Public conversation scenarios: six complete results, permissions and repeat-run guard PASS',
  );
}
