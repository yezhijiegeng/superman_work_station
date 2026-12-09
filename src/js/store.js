/**
 * 超级个体工作台 · 状态层
 *
 * 约定：所有业务规则都写成「纯函数」——输入旧 state，返回新 state，不碰 DOM。
 * 好处是同一套规则既能跑在浏览器里，也能被 node:test 直接单测（见 test/store.test.mjs）。
 */

export const STAGES = ['idea', 'draft', 'review', 'published'];

export const STAGE_LABELS = {
  idea: '灵感',
  draft: '草稿',
  review: '打磨',
  published: '已发布',
};

export const STATUSES = ['todo', 'doing', 'done'];

export const STATUS_LABELS = {
  todo: '待办',
  doing: '进行中',
  done: '已完成',
};

export const STORAGE_KEY = 'solo-os:v1';

/** 一个番茄钟：25 分钟 */
export const FOCUS_SECONDS = 25 * 60;

const DAY = 24 * 60 * 60 * 1000;

let seq = 0;

/** 简易唯一 id：可读前缀 + 时间戳 + 自增，够原型用，也不依赖 crypto */
export function uid(prefix = 'id') {
  seq += 1;
  return `${prefix}_${Date.now().toString(36)}${seq.toString(36)}`;
}

export function emptyState() {
  return {
    version: 1,
    theme: 'dark',
    profile: { name: '我', role: '一人公司', quarter: '2026 Q4' },
    goals: [],
    tasks: [],
    content: [],
    habits: [],
    review: { wins: '', blocks: '', next: '', updatedAt: null },
    focus: { seconds: FOCUS_SECONDS, running: false, sessions: 0 },
  };
}

/* ------------------------------------------------------------------ */
/* 时间工具                                                            */
/* ------------------------------------------------------------------ */

export function startOfDay(ts) {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function sameDay(a, b) {
  return startOfDay(a) === startOfDay(b);
}

/* ------------------------------------------------------------------ */
/* 任务                                                                */
/* ------------------------------------------------------------------ */

export function addTask(state, { title, impact = 2, minutes = 30, goalId = null }) {
  const clean = String(title ?? '').trim();
  if (!clean) return state;

  const task = {
    id: uid('t'),
    title: clean,
    status: 'todo',
    impact: Math.min(3, Math.max(1, Number(impact) || 1)),
    minutes: Math.max(5, Number(minutes) || 30),
    goalId,
    createdAt: Date.now(),
    doneAt: null,
  };

  return { ...state, tasks: [task, ...state.tasks] };
}

export function setTaskStatus(state, id, status) {
  if (!STATUSES.includes(status)) return state;
  return {
    ...state,
    tasks: state.tasks.map((t) =>
      t.id === id
        ? { ...t, status, doneAt: status === 'done' ? t.doneAt ?? Date.now() : null }
        : t,
    ),
  };
}

/** 点一下往前走一格：待办 → 进行中 → 已完成 → 待办 */
export function advanceTask(state, id) {
  const task = state.tasks.find((t) => t.id === id);
  if (!task) return state;
  const next = STATUSES[(STATUSES.indexOf(task.status) + 1) % STATUSES.length];
  return setTaskStatus(state, id, next);
}

export function removeTask(state, id) {
  return { ...state, tasks: state.tasks.filter((t) => t.id !== id) };
}

/* ------------------------------------------------------------------ */
/* 目标（OKR）                                                          */
/* ------------------------------------------------------------------ */

/** 单个目标的完成度：各关键结果的达成率取平均，0—100 */
export function goalProgress(goal) {
  if (!goal || !Array.isArray(goal.krs) || goal.krs.length === 0) return 0;
  const sum = goal.krs.reduce((acc, kr) => {
    const target = Number(kr.target) || 0;
    if (target <= 0) return acc;
    return acc + Math.min(1, Math.max(0, (Number(kr.current) || 0) / target));
  }, 0);
  return Math.round((sum / goal.krs.length) * 100);
}

export function addGoal(state, { title, why = '' }) {
  const clean = String(title ?? '').trim();
  if (!clean) return state;
  const goal = { id: uid('g'), title: clean, why, krs: [], createdAt: Date.now() };
  return { ...state, goals: [...state.goals, goal] };
}

export function addKr(state, goalId, { title, target = 10, unit = '项' }) {
  const clean = String(title ?? '').trim();
  if (!clean) return state;
  return {
    ...state,
    goals: state.goals.map((g) =>
      g.id === goalId
        ? {
            ...g,
            krs: [
              ...g.krs,
              { id: uid('kr'), title: clean, current: 0, target: Math.max(1, Number(target) || 1), unit },
            ],
          }
        : g,
    ),
  };
}

/** 推进关键结果：delta 可正可负，自动夹在 0—target 之间 */
export function bumpKr(state, goalId, krId, delta = 1) {
  return {
    ...state,
    goals: state.goals.map((g) => {
      if (g.id !== goalId) return g;
      return {
        ...g,
        krs: g.krs.map((kr) => {
          if (kr.id !== krId) return kr;
          const next = (Number(kr.current) || 0) + Number(delta);
          return { ...kr, current: Math.min(kr.target, Math.max(0, next)) };
        }),
      };
    }),
  };
}

export function removeGoal(state, goalId) {
  return { ...state, goals: state.goals.filter((g) => g.id !== goalId) };
}

/* ------------------------------------------------------------------ */
/* 内容流水线                                                           */
/* ------------------------------------------------------------------ */

export function nextStage(stage) {
  const i = STAGES.indexOf(stage);
  return i >= 0 && i < STAGES.length - 1 ? STAGES[i + 1] : null;
}

export function prevStage(stage) {
  const i = STAGES.indexOf(stage);
  return i > 0 ? STAGES[i - 1] : null;
}

export function addContent(state, { title, channel = '公众号' }) {
  const clean = String(title ?? '').trim();
  if (!clean) return state;
  const item = { id: uid('c'), title: clean, stage: 'idea', channel, createdAt: Date.now() };
  return { ...state, content: [item, ...state.content] };
}

export function moveContent(state, id, dir = 1) {
  return {
    ...state,
    content: state.content.map((c) => {
      if (c.id !== id) return c;
      const moved = dir > 0 ? nextStage(c.stage) : prevStage(c.stage);
      return moved ? { ...c, stage: moved } : c;
    }),
  };
}

export function removeContent(state, id) {
  return { ...state, content: state.content.filter((c) => c.id !== id) };
}

/* ------------------------------------------------------------------ */
/* 习惯                                                                */
/* ------------------------------------------------------------------ */

export function toggleHabit(state, habitId, day) {
  if (day < 0 || day > 6) return state;
  return {
    ...state,
    habits: state.habits.map((h) => {
      if (h.id !== habitId) return h;
      const days = h.days.slice();
      days[day] = !days[day];
      return { ...h, days };
    }),
  };
}

/* ------------------------------------------------------------------ */
/* 复盘 / 主题 / 专注                                                   */
/* ------------------------------------------------------------------ */

export function saveReview(state, patch) {
  return {
    ...state,
    review: { ...state.review, ...patch, updatedAt: Date.now() },
  };
}

export function setTheme(state, theme) {
  return { ...state, theme: theme === 'light' ? 'light' : 'dark' };
}

export function tickFocus(state, delta = 1) {
  if (!state.focus.running) return state;
  return { ...state, focus: { ...state.focus, seconds: Math.max(0, state.focus.seconds - delta) } };
}

export function completeFocus(state) {
  return {
    ...state,
    focus: { seconds: FOCUS_SECONDS, running: false, sessions: state.focus.sessions + 1 },
  };
}

/* ------------------------------------------------------------------ */
/* 指标                                                                */
/* ------------------------------------------------------------------ */

export function computeMetrics(state, now = Date.now()) {
  const tasks = state.tasks ?? [];
  const done = tasks.filter((t) => t.status === 'done');
  const weekAgo = now - 7 * DAY;

  const doneToday = done.filter((t) => t.doneAt && sameDay(t.doneAt, now));
  const weekDone = done.filter((t) => t.doneAt && t.doneAt >= weekAgo).length;

  const goals = state.goals ?? [];
  const goalAvg = goals.length
    ? Math.round(goals.reduce((acc, g) => acc + goalProgress(g), 0) / goals.length)
    : 0;

  const pipeline = STAGES.reduce((acc, stage) => {
    acc[stage] = (state.content ?? []).filter((c) => c.stage === stage).length;
    return acc;
  }, {});
  pipeline.total = (state.content ?? []).length;

  const cells = (state.habits ?? []).flatMap((h) => h.days);
  const habitRate = cells.length
    ? Math.round((cells.filter(Boolean).length / cells.length) * 100)
    : 0;

  return {
    total: tasks.length,
    todo: tasks.filter((t) => t.status === 'todo').length,
    doing: tasks.filter((t) => t.status === 'doing').length,
    done: done.length,
    weekDone,
    todayDone: doneToday.length,
    todayMinutes: doneToday.reduce((acc, t) => acc + (Number(t.minutes) || 0), 0),
    goalAvg,
    pipeline,
    habitRate,
    focusSessions: state.focus?.sessions ?? 0,
  };
}

/* ------------------------------------------------------------------ */
/* 持久化 + 极简 store                                                 */
/* ------------------------------------------------------------------ */

export function loadState({ storage = null, key = STORAGE_KEY } = {}) {
  if (!storage) return null;
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.tasks)) return null;
    return { ...emptyState(), ...parsed };
  } catch {
    return null;
  }
}

export function saveState({ storage = null, key = STORAGE_KEY, state }) {
  if (!storage) return false;
  try {
    storage.setItem(key, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function clone(value) {
  if (typeof structuredClone === 'function') return structuredClone(value);
  return JSON.parse(JSON.stringify(value));
}

/**
 * 极简 store：state + 订阅。
 * commit(fn) 里拿到的是一份深拷贝，fn 返回新 state 才会真正提交。
 */
export function createStore({ storage = null, initial = null, key = STORAGE_KEY } = {}) {
  let state = loadState({ storage, key }) ?? initial ?? emptyState();
  const listeners = new Set();

  function emit() {
    for (const fn of listeners) fn(state);
  }

  return {
    get() {
      return state;
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    commit(mutator) {
      const next = mutator(clone(state));
      if (!next) return state;
      state = next;
      saveState({ storage, key, state });
      emit();
      return state;
    },
    reset(next) {
      state = next ?? emptyState();
      saveState({ storage, key, state });
      emit();
      return state;
    },
  };
}
