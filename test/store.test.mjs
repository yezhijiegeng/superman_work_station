/**
 * 状态层的单元测试。
 * 这些测试就是 CI 里 `npm test` 跑的东西——改坏了业务规则，流水线会当场变红。
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import {
  addContent,
  addGoal,
  addKr,
  addTask,
  advanceTask,
  bumpKr,
  computeMetrics,
  createStore,
  emptyState,
  goalProgress,
  moveContent,
  setTaskStatus,
  toggleHabit,
} from '../src/js/store.js';

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
  };
}

test('addTask 忽略空标题', () => {
  const before = emptyState();
  const after = addTask(before, { title: '   ' });
  assert.equal(after, before);
  assert.equal(after.tasks.length, 0);
});

test('addTask 把新任务放在最前面，并默认是待办', () => {
  let state = addTask(emptyState(), { title: '写周报' });
  state = addTask(state, { title: '拆解竞品', impact: 3, minutes: 50 });

  assert.equal(state.tasks.length, 2);
  assert.equal(state.tasks[0].title, '拆解竞品');
  assert.equal(state.tasks[0].impact, 3);
  assert.equal(state.tasks[0].status, 'todo');
  assert.equal(state.tasks[1].status, 'todo');
});

test('advanceTask 走完 todo → doing → done → todo 一圈', () => {
  let state = addTask(emptyState(), { title: '一条任务' });
  const id = state.tasks[0].id;

  state = advanceTask(state, id);
  assert.equal(state.tasks[0].status, 'doing');
  assert.equal(state.tasks[0].doneAt, null);

  state = advanceTask(state, id);
  assert.equal(state.tasks[0].status, 'done');
  assert.ok(state.tasks[0].doneAt > 0);

  state = advanceTask(state, id);
  assert.equal(state.tasks[0].status, 'todo');
  assert.equal(state.tasks[0].doneAt, null);
});

test('setTaskStatus 拒绝不认识的状态', () => {
  const state = addTask(emptyState(), { title: '任务' });
  const next = setTaskStatus(state, state.tasks[0].id, 'archive');
  assert.equal(next.tasks[0].status, 'todo');
});

test('goalProgress 按关键结果的达成率求平均', () => {
  const goal = {
    krs: [
      { current: 5, target: 10 },
      { current: 0, target: 4 },
    ],
  };
  assert.equal(goalProgress(goal), 25);
  assert.equal(goalProgress({ krs: [] }), 0);
});

test('addKr 与 bumpKr：进度夹在 0 和目标值之间', () => {
  let state = addGoal(emptyState(), { title: '跑通内容线' });
  const goalId = state.goals[0].id;
  state = addKr(state, goalId, { title: '发布篇数', target: 3, unit: '篇' });

  const krId = state.goals[0].krs[0].id;
  assert.equal(state.goals[0].krs[0].current, 0);

  state = bumpKr(state, goalId, krId, -2);
  assert.equal(state.goals[0].krs[0].current, 0, '不能减到负数');

  state = bumpKr(state, goalId, krId, 10);
  assert.equal(state.goals[0].krs[0].current, 3, '不能超过目标值');
  assert.equal(goalProgress(state.goals[0]), 100);
});

test('内容只能在阶段范围内前后移动', () => {
  let state = addContent(emptyState(), { title: 'CI 不是给大厂用的' });
  const id = state.content[0].id;
  assert.equal(state.content[0].stage, 'idea');

  state = moveContent(state, id, -1);
  assert.equal(state.content[0].stage, 'idea', '第一步不能再往回退');

  state = moveContent(state, id, 1);
  assert.equal(state.content[0].stage, 'draft');

  state = moveContent(state, id, 1);
  state = moveContent(state, id, 1);
  assert.equal(state.content[0].stage, 'published');

  state = moveContent(state, id, 1);
  assert.equal(state.content[0].stage, 'published', '已发布就是终点');
});

test('computeMetrics 统计今日、本周与流水线', () => {
  let state = addTask(emptyState(), { title: 'A', minutes: 45 });
  state = addTask(state, { title: 'B', minutes: 15 });

  const longTask = state.tasks.find((t) => t.title === 'A');
  state = setTaskStatus(state, longTask.id, 'done');

  const m = computeMetrics(state);
  assert.equal(m.total, 2);
  assert.equal(m.done, 1);
  assert.equal(m.todo, 1);
  assert.equal(m.todayDone, 1);
  assert.equal(m.weekDone, 1);
  assert.equal(m.todayMinutes, 45);

  state = addContent(state, { title: '选题 1' });
  const m2 = computeMetrics(state);
  assert.equal(m2.pipeline.total, 1);
  assert.equal(m2.pipeline.idea, 1);
  assert.equal(m2.pipeline.published, 0);
});

test('toggleHabit 只翻转指定的那一格', () => {
  const state = emptyState();
  state.habits = [{ id: 'h1', name: '运动', days: [false, false, false, false, false, false, false] }];

  const next = toggleHabit(state, 'h1', 2);
  assert.deepEqual(next.habits[0].days, [false, false, true, false, false, false, false]);

  const ignored = toggleHabit(next, 'h1', 9);
  assert.equal(ignored, next, '越界的星期不应产生新状态');
});

test('createStore 写入后能被新实例读回来', () => {
  const storage = memoryStorage();
  const first = createStore({ storage, initial: emptyState() });
  first.commit((s) => addTask(s, { title: '持久化测试' }));

  const second = createStore({ storage, initial: emptyState() });
  assert.equal(second.get().tasks.length, 1);
  assert.equal(second.get().tasks[0].title, '持久化测试');
});

test('createStore 遇到损坏的存档会回退到初始状态', () => {
  const storage = memoryStorage();
  storage.setItem('solo-os:v1', '{ 这不是 JSON');
  const store = createStore({ storage, initial: emptyState() });
  assert.deepEqual(store.get(), emptyState());
});

test('订阅者在 commit 之后收到新状态', () => {
  const store = createStore({ initial: emptyState() });
  const seen = [];
  store.subscribe((s) => seen.push(s.tasks.length));
  store.commit((s) => addTask(s, { title: '触发订阅' }));
  assert.deepEqual(seen, [1]);
});
