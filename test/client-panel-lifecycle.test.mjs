import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { setImmediate as nextTurn } from 'node:timers/promises';

// Exercise the actual Manager handlers and activation snapshot without a DOM.
// This hook scheduler is a logic regression fixture, not browser/React acceptance.
const require = createRequire(import.meta.url);
const bundle = await build({
  stdin: {
    contents: `export { Manager } from './src/client/manager.tsx';
      export { PanelSession } from './src/client/panel-session.ts';
      export { emptyDraft, toDraft } from './src/client/model.ts';`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  platform: 'browser',
  format: 'cjs',
  jsx: 'automatic',
  external: ['react', 'react/jsx-runtime'],
});
const response = (data, ok = true) => ({
  ok,
  status: ok ? 200 : 400,
  headers: { get: () => 'application/json' },
  json: async () => data,
});
function find(node, predicate) {
  if (!node || typeof node !== 'object') return;
  if (predicate(node)) return node;
  for (const child of [node.props?.children].flat(Infinity)) {
    const match = find(child, predicate);
    if (match) return match;
  }
}
function harness(
  writeResponse,
  { clean = false, existing = false, view = 'settings', listResponse } = {},
) {
  let hooks = [],
    cursor = 0,
    layouts = [],
    effects = [],
    changed = false,
    tree;
  let connections = [],
    listRequests = 0,
    formResets = 0,
    stateUpdates = 0;
  class Element {
    isConnected = true;
    visible = true;
    disabled = false;
    focus() {
      document.activeElement = this;
    }
    matches(selector) {
      return selector === ':disabled' && this.disabled;
    }
    contains() {
      return true;
    }
    getClientRects() {
      return this.visible ? [{}] : [];
    }
  }
  const document = { activeElement: null };
  const refreshFocus = new Element();
  const headingFocus = new Element();
  const pickerFocus = Object.assign(new Element(), { tagName: 'SELECT' });
  const controlFocus = new Map();
  const formElement = Object.assign(new Element(), {
    reset() {
      formResets++;
    },
    reportValidity: () => true,
    querySelector: () => undefined,
  });
  const fakeReact = {
    useState(init) {
      const i = cursor++;
      if (!(i in hooks)) hooks[i] = typeof init === 'function' ? init() : init;
      return [
        hooks[i],
        (v) => {
          stateUpdates++;
          const next = typeof v === 'function' ? v(hooks[i]) : v;
          if (next !== hooks[i]) changed = true;
          hooks[i] = next;
        },
      ];
    },
    useRef(init) {
      const i = cursor++;
      if (!(i in hooks)) hooks[i] = { current: init };
      return hooks[i];
    },
    useLayoutEffect(fn) {
      cursor++;
      layouts.push(fn);
    },
    useEffect(fn, deps) {
      const i = cursor++,
        previous = hooks[i];
      if (!previous || !deps || deps.some((d, k) => d !== previous.deps[k]))
        effects.push(() => {
          previous?.cleanup?.();
          hooks[i] = { deps, cleanup: fn() };
        });
    },
  };
  const module = { exports: {} };
  runInNewContext(bundle.outputFiles[0].text, {
    module,
    exports: module.exports,
    require: (name) => (name === 'react' ? fakeReact : require(name)),
    AbortController,
    AbortSignal,
    HTMLElement: Element,
    HTMLDetailsElement: class {},
    document,
    requestAnimationFrame: (fn) => {
      fn();
      return 1;
    },
    cancelAnimationFrame() {},
    fetch: async (_url, options) => {
      const body = JSON.parse(options.body);
      if (body.action === 'list') {
        listRequests++;
        return listResponse
          ? listResponse(connections, listRequests)
          : response({ ok: true, connections });
      }
      return writeResponse(body, (next) => {
        connections = next;
      });
    },
  });
  const { Manager, PanelSession, emptyDraft, toDraft } = module.exports;
  const record = {
    ...emptyDraft(),
    id: '0123456789abcdef',
    revision: 1,
    name: 'Saved',
    hasPassword: true,
    enabled: true,
    status: 'enabled',
    toolName: 'synthetic',
  };
  connections = existing ? [record] : [];
  const session = new PanelSession();
  session.write({
    connections,
    selected: existing ? record.id : undefined,
    draft: clean
      ? existing
        ? toDraft(record)
        : emptyDraft()
      : { ...(existing ? toDraft(record) : emptyDraft()), name: 'Draft', user: 'reader' },
    view,
    policyOpen: true,
    dirty: !clean,
    conflict: false,
    pendingMutation: false,
    checking: false,
    scrollTop: 0,
  });
  function render() {
    do {
      changed = false;
      cursor = 0;
      layouts = [];
      tree = Manager({ session });
      const form = find(tree, (n) => n.type === 'form');
      if (form?.ref) form.ref.current = formElement;
      const heading = find(tree, (n) => n.type === 'h2' && n.ref);
      if (heading) heading.ref.current = headingFocus;
      if (tree.ref) tree.ref.current = new Element();
      layouts.forEach((fn) => fn());
      const batch = effects;
      effects = [];
      batch.forEach((fn) => fn());
    } while (changed);
  }
  const settle = async () => {
    await nextTurn();
    render();
  };
  return {
    session,
    record,
    render,
    settle,
    get listRequests() {
      return listRequests;
    },
    get formResets() {
      return formResets;
    },
    get stateUpdates() {
      return stateUpdates;
    },
    get refreshHasFocus() {
      return document.activeElement === refreshFocus;
    },
    get headingHasFocus() {
      return document.activeElement === headingFocus;
    },
    get pickerHasFocus() {
      return document.activeElement === pickerFocus;
    },
    controlHasFocus(label) {
      return document.activeElement === controlFocus.get(label);
    },
    setControlDisabled(label, disabled) {
      controlFocus.get(label).disabled = disabled;
    },
    setRefreshVisible(visible) {
      refreshFocus.visible = visible;
    },
    moveFocusAway() {
      document.activeElement = new Element();
    },
    setConnections(next) {
      connections = next;
    },
    setListResponse(next) {
      listResponse = next;
    },
    checkBanner: () => find(tree, (n) => n.props?.className?.startsWith('dshdb-check-banner')),
    confirmation: () => find(tree, (n) => n.type === 'dialog'),
    connectionPicker: () => find(tree, (n) => n.props?.id === 'dshdb-connection-select'),
    startPickerNavigation(value, temporaryFocusTag) {
      const temporaryFocus = Object.assign(new Element(), { tagName: temporaryFocusTag });
      document.activeElement = temporaryFocus;
      this.connectionPicker().props.onChange({
        target: { value },
        currentTarget: pickerFocus,
      });
      render();
      // A native option is no longer a focus target once its picker closes.
      // Model the observed BODY focus separately from the stable event currentTarget.
      if (temporaryFocusTag === 'OPTION') {
        temporaryFocus.isConnected = false;
        temporaryFocus.visible = false;
      }
      document.activeElement = Object.assign(new Element(), { tagName: 'BODY' });
    },
    change(key, value) {
      find(tree, (n) => n.type?.name === 'ConnectionForm').props.change(key, value);
      render();
    },
    saveDisabled: () =>
      find(tree, (n) => n.type === 'button' && n.props.type === 'submit').props.disabled,
    control: (label) =>
      find(
        tree,
        (n) =>
          n.type === 'button' && (n.props['aria-label'] === label || n.props.children === label),
      ),
    clickControl(label, { loseFocusBeforeEffects = false } = {}) {
      let origin = controlFocus.get(label);
      if (!origin) {
        origin = Object.assign(new Element(), { tagName: 'BUTTON' });
        controlFocus.set(label, origin);
      }
      document.activeElement = origin;
      this.control(label).props.onClick({ currentTarget: origin });
      if (loseFocusBeforeEffects) {
        // The DOM commit disables the original button before the confirmation effect runs.
        origin.disabled = true;
        document.activeElement = Object.assign(new Element(), { tagName: 'BODY' });
      }
      render();
    },
    async mount() {
      render();
      await settle();
    },
    async save() {
      find(tree, (n) => n.type === 'form').props.onSubmit({ preventDefault() {} });
      render();
      await settle();
    },
    startCheck() {
      find(tree, (n) => n.type === 'button' && n.props.children === '测试连接').props.onClick();
      render();
    },
    async check() {
      this.startCheck();
      await settle();
    },
    startRefresh() {
      const control = this.control('刷新连接列表');
      document.activeElement = refreshFocus;
      control.props.onClick();
      render();
    },
    async refresh() {
      this.startRefresh();
      await settle();
    },
    async remount() {
      for (const hook of hooks) hook?.cleanup?.();
      hooks = [];
      effects = [];
      render();
      await settle();
    },
    unmount() {
      for (const hook of hooks) hook?.cleanup?.();
    },
  };
}

test('failed writes remain guarded when failure precedes navigation', async () => {
  for (const write of [
    () => {
      throw new TypeError('synthetic network failure');
    },
    () => ({ ...response(null), headers: { get: () => 'text/html' } }),
    () => ({
      ...response(null),
      json: async () => {
        throw new SyntaxError('truncated');
      },
    }),
    () => response({ ok: true }),
    () => response({ ok: true, connections: [null] }),
    () => response({ ok: false, code: 'ERROR', message: 'Unknown outcome' }, false),
    () => response({ ok: false, committed: true, connectionId: 'missing', connections: [] }, false),
  ]) {
    const h = harness(write);
    await h.mount();
    await h.save();
    assert.equal(h.session.read().conflict, true);
    assert.equal(h.saveDisabled(), true);
    await h.remount();
    assert.equal(h.session.read().draft.name, 'Draft');
    assert.equal(h.session.read().conflict, true);
    assert.equal(h.saveDisabled(), true);
  }
});

test('a complete preflight rejection permits correcting the draft after navigation', async () => {
  const h = harness(() =>
    response({ ok: false, code: 'INVALID_INPUT', message: 'Invalid input' }, false),
  );
  await h.mount();
  await h.save();
  await h.remount();
  assert.equal(h.session.read().conflict, false);
  assert.equal(h.saveDisabled(), false);
});

test('committed responses adopt only the requested record and unknown writes block all mutations', async () => {
  let h;
  h = harness(
    (_body, update) => {
      const saved = { ...h.record, name: 'Draft', user: 'reader', revision: 2 };
      update([saved]);
      return response(
        { ok: false, code: 'ERROR', committed: true, connectionId: saved.id, connections: [saved] },
        false,
      );
    },
    { existing: true },
  );
  await h.mount();
  await h.save();
  await h.remount();
  assert.equal(h.session.read().conflict, false);
  assert.equal(h.session.read().selected, h.record.id);
  assert.equal(h.session.read().dirty, false);
  const wrong = harness(
    () =>
      response(
        {
          ok: false,
          committed: true,
          connectionId: 'other',
          connections: [{ ...h.record, id: 'other' }],
        },
        false,
      ),
    { existing: true },
  );
  await wrong.mount();
  await wrong.save();
  await wrong.remount();
  assert.equal(wrong.session.read().conflict, true);
  assert.equal(wrong.saveDisabled(), true);
  assert.equal(wrong.control('Agent 访问').props.disabled, true);
  assert.equal(wrong.control('删除连接').props.disabled, true);
});

test('clean navigation retains optional authorization expansion without creating a dirty draft', async () => {
  const h = harness(
    () => {
      throw new Error('No write expected');
    },
    { clean: true },
  );
  await h.mount();
  await h.remount();
  assert.equal(h.session.read().policyOpen, true);
  assert.equal(h.session.read().dirty, false);
  assert.equal(h.session.needsExitWarning, false);
});

test('unconfirmed removal disables its confirmation but keeps cancel available', async () => {
  const h = harness(
    () => {
      throw new TypeError('synthetic response lost');
    },
    { existing: true },
  );
  await h.mount();
  h.clickControl('删除连接');
  h.control('确认删除').props.onClick();
  h.render();
  await h.settle();
  assert.equal(h.session.read().conflict, true);
  assert.equal(h.control('确认删除').props.disabled, true);
  assert.equal(h.control('取消').props.disabled, false);
});

const successfulCheck = (body) => {
  assert.equal(body.action, 'test', 'refresh must not write or probe a database');
  return response({ ok: true, result: { rows: [[1]] } });
};
const bannerState = (h) => h.checkBanner()?.props.className;
const draftJSON = (h) => JSON.stringify(h.session.read().draft);
function assertConnectionLabel(h, expected, disabled = false) {
  const picker = h.connectionPicker();
  const trigger = find(picker, (n) => n.type === 'button');
  const displayed = find(trigger, (n) => n.type === 'span');
  const selectedOption = find(
    picker,
    (n) => n.type === 'option' && n.props.value === picker.props.value,
  );
  assert.equal(picker.props.value, h.session.read().selected ?? '');
  assert.ok(selectedOption, 'the controlled value must have a corresponding option');
  assert.equal(selectedOption.props.children, expected);
  assert.equal(displayed.props.children, expected);
  assert.equal(!!selectedOption.props.disabled, disabled);
}
const deferred = () => {
  let resolve, reject;
  const promise = new Promise((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
};

test('unchanged refresh preserves new and saved drafts, completed checks and optional sections', async () => {
  for (const existing of [false, true]) {
    const h = harness(successfulCheck, { existing });
    await h.mount();
    h.change('passwordMode', 'replace');
    h.change('password', 'synthetic-not-a-real-secret');
    await h.check();
    const before = draftJSON(h);
    const resets = h.formResets;
    assert.match(bannerState(h), /success/);
    await h.refresh();
    assert.equal(draftJSON(h), before);
    assert.equal(h.session.read().selected, existing ? h.record.id : undefined);
    assert.equal(h.session.read().dirty, true);
    assert.equal(h.session.read().conflict, false);
    assert.equal(h.session.read().policyOpen, true);
    assert.equal(h.formResets, resets);
    assert.equal(h.confirmation(), undefined);
    assert.match(bannerState(h), /success/);
    assert.equal(h.listRequests, 2);
  }
});

test('runtime-only refresh retains checks while updating visible connection status', async () => {
  const h = harness(successfulCheck, { clean: true, existing: true });
  await h.mount();
  await h.check();
  const before = draftJSON(h);
  h.setConnections([{ ...h.record, status: 'error', error: 'Synthetic runtime state' }]);
  await h.refresh();
  assert.equal(draftJSON(h), before);
  assert.equal(h.session.read().connections[0].status, 'error');
  assert.equal(h.session.read().dirty, false);
  assert.match(bannerState(h), /success/);
  const activity = harness(successfulCheck, { clean: true, existing: true, view: 'activity' });
  await activity.mount();
  await activity.refresh();
  assert.equal(activity.session.read().view, 'activity');
  assert.equal(activity.session.read().policyOpen, true);
});

test('refreshing other connections cannot replace a new form or erase a completed failure', async () => {
  for (const clean of [true, false]) {
    const h = harness(
      () =>
        response({ ok: false, code: 'CONNECT_FAILED', message: 'Synthetic probe failed' }, false),
      { clean },
    );
    await h.mount();
    await h.check();
    const before = draftJSON(h);
    assert.match(bannerState(h), /error/);
    h.setConnections([{ ...h.record, name: 'Another page added this' }]);
    await h.refresh();
    assert.equal(h.session.read().connections.length, 1);
    assert.equal(h.session.read().selected, undefined);
    assert.equal(draftJSON(h), before);
    assert.equal(h.session.read().dirty, !clean);
    assert.match(bannerState(h), /error/);
  }
});

test('changed saved revisions invalidate checks, including invisible credential changes', async () => {
  for (const change of [{ host: 'other.invalid' }, {}]) {
    const h = harness(successfulCheck, { clean: true, existing: true });
    await h.mount();
    await h.check();
    h.setConnections([{ ...h.record, ...change, revision: 2 }]);
    await h.refresh();
    assert.equal(h.session.read().connections[0].revision, 2);
    assert.equal(h.session.read().draft.host, change.host ?? h.record.host);
    assert.equal(h.session.read().dirty, false);
    assert.equal(h.session.read().conflict, false);
    assert.match(bannerState(h), /stale/);
  }
});

test('a public config change cannot keep a stale check even if a list reuses its revision', async () => {
  const h = harness(successfulCheck, { clean: true, existing: true });
  await h.mount();
  await h.check();
  h.setConnections([{ ...h.record, host: 'changed.invalid' }]);
  await h.refresh();
  assert.equal(h.session.read().draft.host, 'changed.invalid');
  assert.match(bannerState(h), /stale/);
});

test('dirty refresh retains local edits and blocks overwrite until explicit discard', async () => {
  const h = harness(successfulCheck, { existing: true });
  await h.mount();
  h.change('passwordMode', 'clear');
  await h.check();
  const before = draftJSON(h);
  h.setConnections([{ ...h.record, name: 'External saved name', revision: 2 }]);
  await h.refresh();
  assert.equal(draftJSON(h), before);
  assert.equal(h.session.read().conflict, true);
  assert.equal(h.saveDisabled(), true);
  assert.equal(h.confirmation(), undefined);
  assert.match(bannerState(h), /stale/);
  h.control('载入已保存配置').props.onClick();
  h.render();
  assert.ok(h.confirmation());
  h.control('继续编辑').props.onClick();
  h.render();
  assert.equal(draftJSON(h), before);
  assert.equal(h.session.read().conflict, true);
  h.control('载入已保存配置').props.onClick();
  h.render();
  h.control('放弃修改').props.onClick();
  h.render();
  await h.settle();
  assert.equal(h.session.read().draft.name, 'External saved name');
  assert.equal(h.session.read().draft.passwordMode, 'keep');
  assert.equal(h.session.read().conflict, false);
  assert.equal(h.session.read().dirty, false);
  assert.equal(h.checkBanner(), undefined);
});

test('deleted clean selection recovers to new while a deleted dirty selection stays protected', async () => {
  for (const clean of [true, false]) {
    const h = harness(successfulCheck, { clean, existing: true });
    await h.mount();
    await h.check();
    const before = draftJSON(h);
    h.setConnections([]);
    await h.refresh();
    if (clean) {
      assert.equal(h.session.read().selected, undefined);
      assert.equal(h.session.read().draft.name, '');
      assert.equal(h.session.read().dirty, false);
      assert.equal(h.checkBanner(), undefined);
    } else {
      assert.equal(draftJSON(h), before);
      assert.equal(h.session.read().selected, h.record.id);
      assert.equal(h.session.read().conflict, true);
      assert.equal(h.saveDisabled(), true);
      assert.match(bannerState(h), /stale/);
      h.control('放弃草稿').props.onClick();
      h.render();
      assert.ok(h.confirmation());
      h.control('放弃修改').props.onClick();
      h.render();
      await h.settle();
      assert.equal(h.session.read().selected, undefined);
      assert.equal(h.session.read().draft.name, '');
      assert.equal(h.session.read().conflict, false);
    }
  }
});

test('refresh failure preserves draft and check and permits a successful retry', async () => {
  const h = harness(successfulCheck, { existing: true });
  await h.mount();
  await h.check();
  const before = draftJSON(h);
  h.setListResponse(() => {
    throw new TypeError('Synthetic list transport failure');
  });
  await h.refresh();
  assert.equal(draftJSON(h), before);
  assert.equal(h.session.read().selected, h.record.id);
  assert.equal(h.session.read().conflict, false);
  assert.match(bannerState(h), /success/);
  assert.equal(h.control('刷新连接列表').props.disabled, false);
  h.setListResponse(undefined);
  await h.refresh();
  assert.equal(draftJSON(h), before);
  assert.match(bannerState(h), /success/);
  assert.equal(h.listRequests, 3);
});

test('refresh serializes duplicate clicks, restores operation focus and is disabled during checks', async () => {
  const h = harness(successfulCheck, { clean: true, existing: true });
  await h.mount();
  const pending = deferred();
  h.setListResponse(() => pending.promise);
  h.startRefresh();
  const duplicate = h.control('刷新连接列表');
  assert.equal(duplicate.props.disabled, true);
  duplicate.props.onClick();
  h.render();
  assert.equal(h.listRequests, 2);
  h.moveFocusAway();
  assert.equal(h.refreshHasFocus, false);
  pending.resolve(response({ ok: true, connections: [h.record] }));
  await h.settle();
  assert.equal(h.refreshHasFocus, true);
  assert.equal(h.control('刷新连接列表').props.disabled, false);

  const check = deferred();
  const checking = harness(() => check.promise, { clean: true, existing: true });
  await checking.mount();
  checking.startCheck();
  assert.equal(checking.control('刷新连接列表').props.disabled, true);
  checking.control('刷新连接列表').props.onClick();
  checking.render();
  assert.equal(checking.listRequests, 1);
  check.resolve(response({ ok: true, result: { rows: [[1]] } }));
  await checking.settle();
  assert.match(bannerState(checking), /success/);
});

test('refresh completion falls back to the detail heading when its initiating control is hidden', async () => {
  const h = harness(successfulCheck, { clean: true, existing: true });
  await h.mount();
  const pending = deferred();
  h.setListResponse(() => pending.promise);
  h.startRefresh();
  h.setRefreshVisible(false);
  h.moveFocusAway();
  pending.resolve(response({ ok: true, connections: [h.record] }));
  await h.settle();
  assert.equal(h.refreshHasFocus, false);
  assert.equal(h.headingHasFocus, true);
});

test('refresh cannot remove an unknown-write guard and initial list failure can recover', async () => {
  const unknown = harness(() => {
    throw new TypeError('Synthetic write outcome unknown');
  });
  await unknown.mount();
  await unknown.save();
  const before = draftJSON(unknown);
  await unknown.refresh();
  assert.equal(draftJSON(unknown), before);
  assert.equal(unknown.session.read().conflict, true);
  assert.equal(unknown.saveDisabled(), true);

  const h = harness(successfulCheck, {
    clean: true,
    existing: true,
    listResponse: () => {
      throw new TypeError('Synthetic initial list failure');
    },
  });
  await h.mount();
  assert.equal(h.control('刷新连接列表').props.disabled, false);
  h.setListResponse(undefined);
  await h.refresh();
  assert.equal(h.session.read().selected, h.record.id);
  assert.equal(h.session.read().draft.name, 'Saved');
  assert.equal(h.session.read().dirty, false);
  assert.equal(h.session.read().conflict, false);
});

test('retrying an initially failed list cannot rebase an existing dirty draft onto external changes', async () => {
  const h = harness(successfulCheck, {
    existing: true,
    listResponse: () => {
      throw new TypeError('Synthetic initial list failure');
    },
  });
  await h.mount();
  const before = draftJSON(h);
  h.setConnections([{ ...h.record, name: 'External save', revision: 2 }]);
  h.setListResponse(undefined);
  await h.refresh();
  assert.equal(draftJSON(h), before);
  assert.equal(h.session.read().selected, h.record.id);
  assert.equal(h.session.read().connections[0].revision, 2);
  assert.equal(h.session.read().conflict, true);
  assert.equal(h.saveDisabled(), true);
});

test('discard after an unknown write must read actual saved state and cannot clear its guard on read failure', async () => {
  let committed;
  const h = harness(
    (_body, update) => {
      committed = { ...h.record, name: 'Committed but response lost', revision: 2 };
      update([committed]);
      throw new TypeError('Synthetic committed response lost');
    },
    { existing: true },
  );
  await h.mount();
  await h.save();
  const before = draftJSON(h);
  assert.equal(h.session.read().connections[0].revision, 1);
  assert.equal(h.session.read().conflict, true);
  h.setListResponse(() => {
    throw new TypeError('Synthetic recovery list failure');
  });
  h.control('载入已保存配置').props.onClick();
  h.render();
  h.control('放弃修改').props.onClick();
  h.render();
  await h.settle();
  assert.equal(h.listRequests, 2);
  assert.equal(draftJSON(h), before);
  assert.equal(h.session.read().conflict, true);
  assert.equal(h.session.read().connections[0].revision, 1);
  assert.equal(h.saveDisabled(), true);

  const pending = deferred();
  h.setListResponse(() => pending.promise);
  h.control('载入已保存配置').props.onClick();
  h.render();
  const confirm = h.control('放弃修改').props.onClick;
  confirm();
  confirm();
  h.render();
  assert.equal(h.listRequests, 3, 'a second queued confirmation must not issue a second read');
  assert.equal(draftJSON(h), before);
  assert.equal(h.session.read().conflict, true);
  pending.resolve(response({ ok: true, connections: [committed] }));
  await h.settle();
  assert.equal(h.session.read().draft.name, committed.name);
  assert.equal(h.session.read().connections[0].revision, 2);
  assert.equal(h.session.read().selected, committed.id);
  assert.equal(h.session.read().conflict, false);
  assert.equal(h.session.read().dirty, false);
});

test('a late recovery list cannot adopt saved state after the panel unmounts', async () => {
  const h = harness(
    () => {
      throw new TypeError('Synthetic unknown write');
    },
    { existing: true },
  );
  await h.mount();
  await h.save();
  const pending = deferred();
  h.setListResponse(() => pending.promise);
  h.control('载入已保存配置').props.onClick();
  h.render();
  h.control('放弃修改').props.onClick();
  h.render();
  h.unmount();
  const stateUpdates = h.stateUpdates;
  pending.resolve(response({ ok: true, connections: [{ ...h.record, revision: 2 }] }));
  await nextTurn();
  assert.equal(h.stateUpdates, stateUpdates);
  assert.equal(h.session.read().conflict, true);
  assert.equal(h.session.read().draft.name, 'Draft');
});

test('connection picker text follows a same-id external rename and status refresh', async () => {
  const h = harness(successfulCheck, { clean: true, existing: true });
  await h.mount();
  assertConnectionLabel(h, 'Saved（MySQL · 已开启）');
  const renamed = { ...h.record, name: '外部重命名后的完整连接名称', revision: 2 };
  h.setConnections([renamed]);
  await h.refresh();
  assert.equal(h.session.read().selected, h.record.id);
  assertConnectionLabel(h, '外部重命名后的完整连接名称（MySQL · 已开启）');
  h.setConnections([{ ...renamed, status: 'error', error: 'Synthetic status changed' }]);
  await h.refresh();
  assertConnectionLabel(h, '外部重命名后的完整连接名称（MySQL · 需要处理）');
});

test('a deleted dirty connection has a matching disabled option until explicit discard', async () => {
  const h = harness(successfulCheck, { existing: true });
  await h.mount();
  const before = draftJSON(h);
  h.setConnections([]);
  await h.refresh();
  assertConnectionLabel(h, '连接已删除（草稿保留）', true);
  assert.equal(draftJSON(h), before);
  assert.equal(h.session.read().conflict, true);
  assert.equal(h.saveDisabled(), true);
  h.control('放弃草稿').props.onClick();
  h.render();
  h.control('放弃修改').props.onClick();
  h.render();
  await h.settle();
  assertConnectionLabel(h, '新建连接');
  assert.equal(h.session.read().selected, undefined);
  assert.equal(h.session.read().draft.name, '');
  assert.equal(h.session.read().conflict, false);
});

test('canceling a dirty picker navigation keeps both the displayed and selected labels on the original connection', async () => {
  const h = harness(successfulCheck, { existing: true });
  await h.mount();
  const other = { ...h.record, id: 'fedcba9876543210', name: 'Other connection' };
  h.setConnections([h.record, other]);
  await h.refresh();
  const before = draftJSON(h);
  h.connectionPicker().props.onChange({ target: { value: other.id } });
  h.render();
  assert.ok(h.confirmation());
  assertConnectionLabel(h, 'Saved（MySQL · 已开启）');
  h.control('继续编辑').props.onClick();
  h.render();
  assert.equal(draftJSON(h), before);
  assertConnectionLabel(h, 'Saved（MySQL · 已开启）');
  h.connectionPicker().props.onChange({ target: { value: other.id } });
  h.render();
  h.control('放弃修改').props.onClick();
  h.render();
  assertConnectionLabel(h, 'Other connection（MySQL · 已开启）');
  assert.equal(h.session.read().selected, other.id);
  assert.equal(h.session.read().dirty, false);
});

test('continuing or escaping a dirty picker confirmation restores focus to its stable select origin', async () => {
  for (const temporaryFocusTag of ['OPTION', 'BODY']) {
    for (const dismissal of ['continue', 'escape']) {
      const h = harness(successfulCheck, { existing: true });
      await h.mount();
      const before = draftJSON(h);
      h.startPickerNavigation('', temporaryFocusTag);
      assert.ok(h.confirmation());
      assert.equal(h.pickerHasFocus, false);
      if (dismissal === 'continue') {
        h.control('继续编辑').props.onClick();
      } else {
        let prevented = false,
          stopped = false;
        h.confirmation().props.onCancel({
          preventDefault() {
            prevented = true;
          },
          stopPropagation() {
            stopped = true;
          },
        });
        assert.equal(prevented, true);
        assert.equal(stopped, true);
      }
      h.render();
      assert.equal(h.confirmation(), undefined);
      assert.equal(h.pickerHasFocus, true, `${temporaryFocusTag} → ${dismissal}`);
      assert.equal(draftJSON(h), before);
      assert.equal(h.session.read().selected, h.record.id);
      assert.equal(h.session.read().dirty, true);
      assertConnectionLabel(h, 'Saved（MySQL · 已开启）');
    }
  }
});

test('delete and ordinary navigation confirmations retain their synchronous button focus origin', async () => {
  for (const trigger of ['删除连接', '新建连接']) {
    for (const dismissal of ['cancel', 'escape']) {
      const h = harness(successfulCheck, { existing: true });
      await h.mount();
      const before = draftJSON(h);
      h.clickControl(trigger, { loseFocusBeforeEffects: true });
      assert.ok(h.confirmation());
      assert.equal(h.controlHasFocus(trigger), false);
      if (dismissal === 'cancel') {
        h.control(trigger === '删除连接' ? '取消' : '继续编辑').props.onClick();
      } else {
        h.confirmation().props.onCancel({ preventDefault() {}, stopPropagation() {} });
      }
      // The closing dialog render makes its initiating control available again.
      h.setControlDisabled(trigger, false);
      h.render();
      assert.equal(h.confirmation(), undefined);
      assert.equal(h.controlHasFocus(trigger), true, `${trigger} → ${dismissal}`);
      assert.equal(draftJSON(h), before);
      assert.equal(h.session.read().selected, h.record.id);
      assertConnectionLabel(h, 'Saved（MySQL · 已开启）');
      assert.equal(h.listRequests, 1, 'canceling does not send recovery reads or mutations');
    }
  }
});
