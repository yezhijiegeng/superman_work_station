/**
 * 超级个体工作台 · 视图层
 * 只做三件事：把 state 渲染成 HTML、把点击翻译成 store 操作、把结果提示给人。
 */

import {
  addContent,
  addGoal,
  addKr,
  addTask,
  advanceTask,
  bumpKr,
  completeFocus,
  computeMetrics,
  createStore,
  FOCUS_SECONDS,
  goalProgress,
  moveContent,
  removeContent,
  removeGoal,
  removeTask,
  saveReview,
  setTheme,
  setTaskStatus,
  STAGE_LABELS,
  STAGES,
  STATUS_LABELS,
  STATUSES,
  toggleHabit,
} from './store.js';
import { seedState } from './seed.js';

const $ = (sel, root = document) => root.querySelector(sel);

const DAY_LABELS = ['一', '二', '三', '四', '五', '六', '日'];
const CHANNELS = ['公众号', '视频号', '小红书', '掘金', '播客'];

const ICONS = {
  grid: '<rect x="4" y="4" width="7" height="7" rx="1.6"/><rect x="13" y="4" width="7" height="7" rx="1.6"/><rect x="4" y="13" width="7" height="7" rx="1.6"/><rect x="13" y="13" width="7" height="7" rx="1.6"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.4"/>',
  board: '<rect x="3.5" y="4" width="4.5" height="16" rx="1.4"/><rect x="10" y="4" width="4.5" height="10" rx="1.4"/><rect x="16.5" y="4" width="4" height="13" rx="1.4"/>',
  pen: '<path d="M4 20h4L18.5 9.5a2.1 2.1 0 0 0-3-3L5 17z"/><path d="m14 6 3.5 3.5"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.4 6.7"/><path d="M20 5v6h-6"/>',
};

const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] ?? ''}</svg>`;

const VIEWS = [
  {
    id: 'overview',
    label: '总览',
    icon: 'grid',
    title: '总览',
    eyebrow: 'OVERVIEW',
    sub: (s) => `${todayLabel()} · ${s.profile.role}`,
  },
  {
    id: 'goals',
    label: '目标',
    icon: 'target',
    title: '目标',
    eyebrow: 'OKR',
    sub: () => '先想清楚要什么，再决定做什么',
  },
  {
    id: 'tasks',
    label: '任务',
    icon: 'board',
    title: '任务看板',
    eyebrow: 'BOARD',
    sub: (s) => `${s.tasks.filter((t) => t.status !== 'done').length} 项待处理`,
  },
  {
    id: 'content',
    label: '内容',
    icon: 'pen',
    title: '内容流水线',
    eyebrow: 'PIPELINE',
    sub: () => '灵感不会自己变成作品，得有一条流水线',
  },
  {
    id: 'review',
    label: '复盘',
    icon: 'refresh',
    title: '周复盘',
    eyebrow: 'REVIEW',
    sub: () => '把这一周变成下一步的判断',
  },
];

/* ------------------------------------------------------------------ */
/* 小工具                                                              */
/* ------------------------------------------------------------------ */

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[c]);
}

function todayLabel() {
  return new Date().toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' });
}

function greetingText() {
  const h = new Date().getHours();
  if (h < 6) return '还没睡';
  if (h < 11) return '早上好';
  if (h < 14) return '中午好';
  if (h < 18) return '下午好';
  return '晚上好';
}

function relTime(ts) {
  const diff = Date.now() - ts;
  const day = 24 * 60 * 60 * 1000;
  if (diff < 60 * 60 * 1000) return '不到 1 小时前';
  if (diff < day) return `${Math.round(diff / (60 * 60 * 1000))} 小时前`;
  return `${Math.round(diff / day)} 天前`;
}

function bar(pct, cls = '') {
  const w = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
  return `<div class="bar ${cls}"><i style="width:${w}%"></i></div>`;
}

function goalTitle(state, id) {
  return state.goals.find((g) => g.id === id)?.title ?? '';
}

function metric(label, value, unit, foot) {
  return `<div class="metric">
    <div class="metric-label">${label}</div>
    <div class="metric-value">${value}<small>${unit}</small></div>
    <div class="metric-foot">${foot}</div>
  </div>`;
}

/* ------------------------------------------------------------------ */
/* 视图：总览                                                          */
/* ------------------------------------------------------------------ */

function viewOverview(state) {
  const m = computeMetrics(state);
  const focus = state.tasks
    .filter((t) => t.status !== 'done')
    .sort((a, b) => b.impact - a.impact || a.minutes - b.minutes)
    .slice(0, 3);

  return `<div class="grid">
    <div class="metrics">
      ${metric('本周完成', m.weekDone, '项', `今天 ${m.todayDone} 项`)}
      ${metric('今日投入', m.todayMinutes, '分钟', `专注 ${m.focusSessions} 个番茄`)}
      ${metric('目标进度', m.goalAvg, '%', `${state.goals.length} 个目标`)}
      ${metric('内容在途', m.pipeline.total - m.pipeline.published, '篇', `已发布 ${m.pipeline.published} 篇`)}
    </div>

    <section class="hero span-7">
      <p class="hero-greet">${greetingText()}，${esc(state.profile.name)} · ${esc(state.profile.quarter)}</p>
      <h2>今天只做 <em>3</em> 件有杠杆的事</h2>
      <div class="focus-list">
        ${
          focus.length
            ? focus.map(focusRow).join('')
            : '<p class="focus-empty">今天没有待办。去「目标」页拆一条出来。</p>'
        }
      </div>
      <form class="quick-add" data-form="add-task" style="margin-top:14px">
        <input name="title" placeholder="记一件要做的事，回车添加" autocomplete="off" />
        <button class="btn btn-primary" type="submit">添加</button>
      </form>
    </section>

    <section class="card span-5">
      <div class="card-head"><h2>本周节奏</h2><span class="hint">习惯完成 ${m.habitRate}%</span></div>
      ${habitTable(state)}
    </section>

    <section class="card span-7">
      <div class="card-head">
        <h2>目标进度</h2>
        <button class="card-link" data-act="nav" data-view="goals" type="button">全部目标 →</button>
      </div>
      ${
        state.goals
          .map((g) => {
            const p = goalProgress(g);
            return `<div class="kr">
              <div class="kr-name">${esc(g.title)}</div>
              <div class="kr-bar">${bar(p)}</div>
              <div class="kr-num">${p}%</div>
            </div>`;
          })
          .join('') || '<p class="focus-empty">还没有目标。</p>'
      }
    </section>

    <section class="card span-5">
      <div class="card-head">
        <h2>内容流水</h2>
        <button class="card-link" data-act="nav" data-view="content" type="button">去推进 →</button>
      </div>
      ${STAGES.map((st) => {
        const total = m.pipeline.total || 1;
        return `<div class="kr">
          <div class="kr-name">${STAGE_LABELS[st]}</div>
          <div class="kr-bar">${bar((m.pipeline[st] / total) * 100, st === 'published' ? 'ok' : '')}</div>
          <div class="kr-num">${m.pipeline[st]}</div>
        </div>`;
      }).join('')}
    </section>
  </div>`;
}

function focusRow(t) {
  const goal = t.goalId ? ` · ${esc(goalTitle(store.get(), t.goalId))}` : '';
  return `<div class="focus-item">
    <button class="check" data-act="task-done" data-id="${t.id}" type="button" aria-label="标记完成"></button>
    <div class="label">${esc(t.title)}<small>杠杆 ${t.impact}/3 · ${t.minutes} 分钟${goal}</small></div>
    <span class="chip">${STATUS_LABELS[t.status]}</span>
  </div>`;
}

function habitTable(state) {
  const head = `<div class="habit-labels"><span></span>${DAY_LABELS.map((d) => `<span>${d}</span>`).join('')}</div>`;
  const rows = state.habits
    .map(
      (h) => `<div class="habit">
        <div class="habit-name" title="${esc(h.name)}">${esc(h.name)}</div>
        ${h.days
          .map(
            (on, i) =>
              `<button class="habit-day ${on ? 'on' : ''}" data-act="habit" data-id="${h.id}" data-day="${i}" type="button" aria-label="${esc(h.name)} 周${DAY_LABELS[i]}"></button>`,
          )
          .join('')}
      </div>`,
    )
    .join('');
  return head + rows;
}

/* ------------------------------------------------------------------ */
/* 视图：目标                                                          */
/* ------------------------------------------------------------------ */

function viewGoals(state) {
  return `<div class="grid">
    <section class="card span-12">
      <div class="card-head"><h2>加一个目标</h2><span class="hint">目标给方向，KR 给可数的进度</span></div>
      <form class="quick-add" data-form="add-goal">
        <input name="title" placeholder="这一季度最重要的一件事" autocomplete="off" />
        <input name="why" placeholder="为什么是它（可留空）" autocomplete="off" />
        <button class="btn btn-primary" type="submit">创建</button>
      </form>
    </section>
    ${state.goals.map(goalCard).join('')}
  </div>`;
}

function goalCard(g) {
  const p = goalProgress(g);
  const krs =
    g.krs
      .map((kr) => {
        const pct = kr.target ? (kr.current / kr.target) * 100 : 0;
        return `<div class="kr">
          <div class="kr-name">${esc(kr.title)}</div>
          <div class="kr-bar">${bar(pct)}</div>
          <div class="kr-num">${kr.current}/${kr.target}${esc(kr.unit)}</div>
          <div class="kr-ctrl">
            <button class="mini" data-act="kr-minus" data-goal="${g.id}" data-kr="${kr.id}" type="button" aria-label="减少">−</button>
            <button class="mini" data-act="kr-plus" data-goal="${g.id}" data-kr="${kr.id}" type="button" aria-label="增加">+</button>
          </div>
        </div>`;
      })
      .join('') || '<p class="focus-empty">还没有关键结果，先在下面加一条。</p>';

  return `<article class="goal span-6">
    <div class="goal-head">
      <div>
        <div class="goal-title">${esc(g.title)}</div>
        ${g.why ? `<div class="goal-why">${esc(g.why)}</div>` : ''}
      </div>
      <div class="goal-pct">${p}%</div>
    </div>
    ${bar(p)}
    <div style="margin-top:10px">${krs}</div>
    <form class="quick-add" data-form="add-kr" data-id="${g.id}" style="margin-top:12px">
      <input name="title" placeholder="关键结果，如：发布 12 篇" autocomplete="off" />
      <input name="target" type="number" min="1" value="10" aria-label="目标值" style="max-width:84px" />
      <button class="btn btn-sm" type="submit">+ KR</button>
    </form>
    <div class="goal-foot">
      <button class="card-link" data-act="goal-remove" data-id="${g.id}" type="button">删除目标</button>
    </div>
  </article>`;
}

/* ------------------------------------------------------------------ */
/* 视图：任务看板                                                       */
/* ------------------------------------------------------------------ */

function viewTasks(state) {
  return `<div class="grid">
    <section class="card span-12">
      <div class="card-head"><h2>快速添加</h2><span class="hint">点卡片上的 → 推进一档</span></div>
      <form class="quick-add" data-form="add-task">
        <input name="title" placeholder="要做什么？" autocomplete="off" />
        <select name="impact" aria-label="杠杆等级" style="max-width:118px">
          <option value="1">低杠杆</option>
          <option value="2" selected>中杠杆</option>
          <option value="3">高杠杆</option>
        </select>
        <button class="btn btn-primary" type="submit">添加</button>
      </form>
    </section>
    <div class="kanban span-12">
      ${STATUSES.map((status) => {
        const list = state.tasks.filter((t) => t.status === status);
        return `<div class="column">
          <div class="column-head"><span class="dot ${status}"></span>${STATUS_LABELS[status]}<b>${list.length}</b></div>
          ${list.length ? list.map((t) => taskCard(t, state)).join('') : '<div class="column-empty">空</div>'}
        </div>`;
      }).join('')}
    </div>
  </div>`;
}

function taskCard(t, state) {
  const goal = t.goalId ? goalTitle(state, t.goalId) : '';
  return `<article class="task ${t.status === 'done' ? 'done' : ''}">
    <div class="task-main">
      <div class="task-title">${esc(t.title)}</div>
      <div class="task-meta">
        <span class="dots">${[1, 2, 3].map((i) => `<i class="${i <= t.impact ? 'on' : ''}"></i>`).join('')}</span>
        <span>${t.minutes} 分钟</span>
        ${goal ? `<span class="chip">${esc(goal)}</span>` : ''}
      </div>
    </div>
    <div class="task-actions">
      <button class="mini" data-act="task-advance" data-id="${t.id}" type="button" title="推进状态">→</button>
      <button class="mini danger" data-act="task-remove" data-id="${t.id}" type="button" title="删除">×</button>
    </div>
  </article>`;
}

/* ------------------------------------------------------------------ */
/* 视图：内容流水线                                                     */
/* ------------------------------------------------------------------ */

function viewContent(state) {
  return `<div class="grid">
    <section class="card span-12">
      <div class="card-head"><h2>记下一个选题</h2><span class="hint">灵感 → 草稿 → 打磨 → 发布</span></div>
      <form class="quick-add" data-form="add-content">
        <input name="title" placeholder="一句话说清这个选题" autocomplete="off" />
        <select name="channel" aria-label="渠道" style="max-width:118px">
          ${CHANNELS.map((c) => `<option value="${c}">${c}</option>`).join('')}
        </select>
        <button class="btn btn-primary" type="submit">入池</button>
      </form>
    </section>
    <div class="pipeline span-12">
      ${STAGES.map((stage) => {
        const list = state.content.filter((c) => c.stage === stage);
        return `<div class="stage" data-stage="${stage}">
          <div class="stage-head"><span>${STAGE_LABELS[stage]}</span><b>${list.length}</b></div>
          ${
            list.length
              ? list
                  .map(
                    (c) => `<article class="content-card">
                      <div class="content-title">${esc(c.title)}</div>
                      <div class="content-foot">
                        <span class="chip">${esc(c.channel)}</span>
                        <span style="display:flex;gap:4px">
                          <button class="mini" data-act="content-back" data-id="${c.id}" type="button" title="退回上一阶段">←</button>
                          <button class="mini" data-act="content-next" data-id="${c.id}" type="button" title="推进">→</button>
                          <button class="mini danger" data-act="content-remove" data-id="${c.id}" type="button" title="删除">×</button>
                        </span>
                      </div>
                    </article>`,
                  )
                  .join('')
              : '<div class="column-empty">空</div>'
          }
        </div>`;
      }).join('')}
    </div>
  </div>`;
}

/* ------------------------------------------------------------------ */
/* 视图：复盘                                                          */
/* ------------------------------------------------------------------ */

function viewReview(state) {
  const m = computeMetrics(state);
  const rows = [
    ['任务完成', `${m.weekDone} 项 / 共 ${m.total} 项`],
    ['今日投入', `${m.todayMinutes} 分钟`],
    ['目标平均进度', `${m.goalAvg}%`],
    ['习惯完成率', `${m.habitRate}%`],
    ['内容在途', `${m.pipeline.total - m.pipeline.published} 篇`],
    ['番茄数', `${m.focusSessions} 个`],
  ];

  return `<div class="grid">
    <section class="card span-7">
      <div class="card-head">
        <h2>这一周</h2>
        <span class="hint">${state.review.updatedAt ? `上次保存 ${relTime(state.review.updatedAt)}` : '还没写过'}</span>
      </div>
      <form data-form="review">
        <div class="field">
          <label for="rv-wins">做对了什么</label>
          <textarea id="rv-wins" name="wins" placeholder="哪些动作值得重复？">${esc(state.review.wins)}</textarea>
        </div>
        <div class="field">
          <label for="rv-blocks">卡在哪里</label>
          <textarea id="rv-blocks" name="blocks" placeholder="哪些事在偷偷吃掉你的时间？">${esc(state.review.blocks)}</textarea>
        </div>
        <div class="field">
          <label for="rv-next">下周只做三件</label>
          <textarea id="rv-next" name="next" placeholder="写不下三件，就说明还没想清楚">${esc(state.review.next)}</textarea>
        </div>
        <div class="review-meta">
          <span>保存到本机浏览器，不上传</span>
          <button class="btn btn-primary btn-sm" type="submit">保存复盘</button>
        </div>
      </form>
    </section>

    <section class="card span-5">
      <div class="card-head"><h2>数据对照</h2><span class="hint">用数字校准感受</span></div>
      ${rows
        .map(
          ([k, v]) => `<div class="kr">
            <div class="kr-name">${k}</div>
            <div class="kr-num">${v}</div>
          </div>`,
        )
        .join('')}
      <div class="review-item" style="margin-top:12px">
        <b>提示</b>复盘只回答三个问题：哪件事真的产生了结果？哪件事只是在忙？下周砍掉什么？
      </div>
    </section>
  </div>`;
}

/* ------------------------------------------------------------------ */
/* 渲染                                                                */
/* ------------------------------------------------------------------ */

const RENDERERS = {
  overview: viewOverview,
  goals: viewGoals,
  tasks: viewTasks,
  content: viewContent,
  review: viewReview,
};

const store = createStore({ storage: window.localStorage, initial: seedState() });

let currentView = 'overview';
let pendingFocus = null;

function render() {
  const state = store.get();
  const meta = VIEWS.find((v) => v.id === currentView) ?? VIEWS[0];

  document.documentElement.dataset.theme = state.theme;
  $('#view-title').textContent = meta.title;
  $('#view-eyebrow').textContent = meta.eyebrow;
  $('#view-sub').textContent = meta.sub(state);

  renderNav(state);
  $('#view').innerHTML = (RENDERERS[currentView] ?? viewOverview)(state);
  paintFocus();

  if (pendingFocus) {
    const el = $(pendingFocus);
    if (el) el.focus();
    pendingFocus = null;
  }
}

function renderNav(state) {
  const open = state.tasks.filter((t) => t.status !== 'done').length;
  $('#nav').innerHTML = VIEWS.map((v) => {
    const count = v.id === 'tasks' ? open : v.id === 'goals' ? state.goals.length : 0;
    return `<button class="nav-item ${v.id === currentView ? 'active' : ''}" data-act="nav" data-view="${v.id}" type="button">
      ${icon(v.icon)}
      <span>${v.label}</span>
      ${count ? `<em class="nav-count" style="font-style:normal">${count}</em>` : ''}
    </button>`;
  }).join('');
}

function go(view) {
  if (RENDERERS[view]) currentView = view;
  render();
}

/* ------------------------------------------------------------------ */
/* 提示                                                                */
/* ------------------------------------------------------------------ */

let toastTimer = null;

function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 1800);
}

/* ------------------------------------------------------------------ */
/* 专注计时（本地变量驱动，避免每秒重渲染整页）                          */
/* ------------------------------------------------------------------ */

let focusRunning = false;
let focusLeft = store.get().focus.seconds || FOCUS_SECONDS;

function paintFocus() {
  const mm = String(Math.floor(focusLeft / 60)).padStart(2, '0');
  const ss = String(focusLeft % 60).padStart(2, '0');
  const timeEl = $('#focus-time');
  timeEl.textContent = `${mm}:${ss}`;
  $('#focus-toggle').textContent = focusRunning ? '暂停' : '开始';
  $('#focus-sessions').textContent = `${store.get().focus.sessions} 个番茄`;
  $('.focus-box').classList.toggle('running', focusRunning);
}

function persistFocus() {
  store.commit((s) => ({ ...s, focus: { ...s.focus, running: focusRunning, seconds: focusLeft } }));
}

function toggleFocus() {
  focusRunning = !focusRunning;
  persistFocus();
  toast(focusRunning ? '开始 25 分钟深度工作' : '已暂停');
}

function resetFocus() {
  focusRunning = false;
  focusLeft = FOCUS_SECONDS;
  persistFocus();
  toast('计时已重置');
}

function tickFocusClock() {
  if (!focusRunning) return;
  focusLeft -= 1;
  if (focusLeft <= 0) {
    focusRunning = false;
    focusLeft = FOCUS_SECONDS;
    store.commit((s) => completeFocus(s));
    toast('一个番茄完成，起来走两步');
    return;
  }
  paintFocus();
}

/* ------------------------------------------------------------------ */
/* 命令面板                                                            */
/* ------------------------------------------------------------------ */

const COMMANDS = [
  { id: 'nav-overview', label: '跳到：总览', tag: '页面', run: () => go('overview') },
  { id: 'nav-goals', label: '跳到：目标', tag: '页面', run: () => go('goals') },
  { id: 'nav-tasks', label: '跳到：任务看板', tag: '页面', run: () => go('tasks') },
  { id: 'nav-content', label: '跳到：内容流水线', tag: '页面', run: () => go('content') },
  { id: 'nav-review', label: '跳到：周复盘', tag: '页面', run: () => go('review') },
  {
    id: 'new-task',
    label: '新建任务',
    tag: '动作',
    run: () => {
      go('tasks');
      const el = $('[data-form="add-task"] input[name="title"]');
      if (el) el.focus();
    },
  },
  {
    id: 'theme',
    label: '切换明暗主题',
    tag: '外观',
    run: () => store.commit((s) => setTheme(s, s.theme === 'dark' ? 'light' : 'dark')),
  },
  { id: 'export', label: '导出数据 JSON', tag: '数据', run: exportJSON },
  { id: 'reset', label: '重置为演示数据', tag: '数据', run: resetAll },
];

let paletteIndex = 0;
let paletteMatches = [];
let paletteOpen = false;

function openPalette() {
  paletteOpen = true;
  $('#palette').hidden = false;
  $('#palette-input').value = '';
  paletteIndex = 0;
  renderPalette('');
  $('#palette-input').focus();
}

function closePalette() {
  paletteOpen = false;
  $('#palette').hidden = true;
}

function renderPalette(query) {
  const q = query.trim().toLowerCase();
  paletteMatches = COMMANDS.filter(
    (c) => !q || c.label.toLowerCase().includes(q) || c.tag.toLowerCase().includes(q),
  );
  paletteIndex = Math.min(paletteIndex, Math.max(0, paletteMatches.length - 1));

  $('#palette-list').innerHTML = paletteMatches.length
    ? paletteMatches
        .map(
          (c, i) =>
            `<li class="palette-item ${i === paletteIndex ? 'active' : ''}" data-act="palette-run" data-id="${c.id}">
              <span>${c.label}</span><span class="tag">${c.tag}</span>
            </li>`,
        )
        .join('')
    : '<li class="palette-empty">没有匹配的命令</li>';
}

function runCommand(id) {
  const cmd = COMMANDS.find((c) => c.id === id);
  closePalette();
  if (cmd) cmd.run();
}

function exportJSON() {
  const data = JSON.stringify(store.get(), null, 2);
  const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `solo-os-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  toast('已导出当前数据');
}

function resetAll() {
  if (!window.confirm('确定重置为演示数据？当前修改会丢失。')) return;
  store.reset(seedState());
  focusLeft = FOCUS_SECONDS;
  focusRunning = false;
  paintFocus();
  toast('已重置为演示数据');
}

/* ------------------------------------------------------------------ */
/* 事件绑定                                                            */
/* ------------------------------------------------------------------ */

document.addEventListener('click', (event) => {
  const target = event.target.closest('[data-act]');
  if (!target) return;

  const { act, id, view, goal, kr, day } = target.dataset;

  switch (act) {
    case 'nav':
      event.preventDefault();
      go(view);
      break;
    case 'palette':
      openPalette();
      break;
    case 'palette-run':
      runCommand(id);
      break;
    case 'theme':
      store.commit((s) => setTheme(s, s.theme === 'dark' ? 'light' : 'dark'));
      break;
    case 'task-done':
      store.commit((s) => setTaskStatus(s, id, 'done'));
      toast('完成一件，记一笔');
      break;
    case 'task-advance':
      store.commit((s) => advanceTask(s, id));
      break;
    case 'task-remove':
      store.commit((s) => removeTask(s, id));
      break;
    case 'goal-remove':
      if (window.confirm('删除这个目标？')) store.commit((s) => removeGoal(s, id));
      break;
    case 'kr-plus':
      store.commit((s) => bumpKr(s, goal, kr, 1));
      break;
    case 'kr-minus':
      store.commit((s) => bumpKr(s, goal, kr, -1));
      break;
    case 'content-next':
      store.commit((s) => moveContent(s, id, 1));
      break;
    case 'content-back':
      store.commit((s) => moveContent(s, id, -1));
      break;
    case 'content-remove':
      store.commit((s) => removeContent(s, id));
      break;
    case 'habit':
      store.commit((s) => toggleHabit(s, id, Number(day)));
      break;
    default:
      break;
  }
});

document.addEventListener('submit', (event) => {
  const form = event.target;
  if (!(form instanceof HTMLFormElement)) return;

  const kind = form.dataset.form;
  if (!kind) return;

  event.preventDefault();
  const data = new FormData(form);

  switch (kind) {
    case 'add-task': {
      const title = String(data.get('title') ?? '').trim();
      if (!title) return toast('先写一句要做什么');
      const impact = Number(data.get('impact') ?? 2) || 2;
      store.commit((s) => addTask(s, { title, impact }));
      pendingFocus = '[data-form="add-task"] input[name="title"]';
      toast('已加入待办');
      break;
    }
    case 'add-goal': {
      const title = String(data.get('title') ?? '').trim();
      if (!title) return toast('目标得有个名字');
      store.commit((s) => addGoal(s, { title, why: String(data.get('why') ?? '').trim() }));
      toast('目标已创建');
      break;
    }
    case 'add-kr': {
      const title = String(data.get('title') ?? '').trim();
      if (!title) return toast('写一条可数的关键结果');
      const target = Number(data.get('target') ?? 1) || 1;
      store.commit((s) => addKr(s, form.dataset.id, { title, target }));
      toast('关键结果已添加');
      break;
    }
    case 'add-content': {
      const title = String(data.get('title') ?? '').trim();
      if (!title) return toast('先记下一个选题');
      store.commit((s) =>
        addContent(s, { title, channel: String(data.get('channel') ?? '公众号') }),
      );
      pendingFocus = '[data-form="add-content"] input[name="title"]';
      toast('已放进灵感池');
      break;
    }
    case 'review': {
      store.commit((s) =>
        saveReview(s, {
          wins: String(data.get('wins') ?? ''),
          blocks: String(data.get('blocks') ?? ''),
          next: String(data.get('next') ?? ''),
        }),
      );
      toast('复盘已保存');
      break;
    }
    default:
      break;
  }
});

$('#focus-toggle').addEventListener('click', toggleFocus);
$('#focus-reset').addEventListener('click', resetFocus);

$('#palette-input').addEventListener('input', (event) => {
  paletteIndex = 0;
  renderPalette(event.target.value);
});

document.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();

  if ((event.metaKey || event.ctrlKey) && key === 'k') {
    event.preventDefault();
    paletteOpen ? closePalette() : openPalette();
    return;
  }

  if (!paletteOpen) return;

  if (event.key === 'Escape') {
    closePalette();
    return;
  }

  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    if (!paletteMatches.length) return;
    const step = event.key === 'ArrowDown' ? 1 : -1;
    paletteIndex = (paletteIndex + step + paletteMatches.length) % paletteMatches.length;
    renderPalette($('#palette-input').value);
    return;
  }

  if (event.key === 'Enter') {
    event.preventDefault();
    const cmd = paletteMatches[paletteIndex];
    if (cmd) runCommand(cmd.id);
  }
});

$('#palette').addEventListener('click', (event) => {
  if (event.target === $('#palette')) closePalette();
});

/* ------------------------------------------------------------------ */
/* 启动                                                                */
/* ------------------------------------------------------------------ */

store.subscribe(render);
render();
setInterval(tickFocusClock, 1000);
