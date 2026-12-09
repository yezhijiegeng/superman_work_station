/**
 * 首次打开时的演示数据。
 * 全部是「看起来像真的」的一人公司素材，方便你直接点着玩，再逐块替换成自己的。
 */

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

const done = (d) => ({ status: 'done', doneAt: Date.now() - d, createdAt: Date.now() - d - HOUR });

export function seedState() {
  return {
    version: 1,
    theme: 'dark',
    profile: { name: 'Melissa', role: '独立产品人 / 一人公司', quarter: '2026 Q4' },
    goals: [
      {
        id: 'g1',
        title: '把工作台做成能拿出去讲的作品',
        why: '作品是超级个体最好的简历',
        krs: [
          { id: 'kr1', title: '可用视图', current: 5, target: 5, unit: '个' },
          { id: 'kr2', title: '公网可访问地址', current: 0, target: 1, unit: '个' },
          { id: 'kr3', title: '真实用户反馈', current: 4, target: 10, unit: '条' },
        ],
      },
      {
        id: 'g2',
        title: '内容资产：稳定输出',
        why: '输出是最低成本的杠杆',
        krs: [
          { id: 'kr4', title: '发布篇数', current: 1, target: 12, unit: '篇' },
          { id: 'kr5', title: '订阅人数', current: 120, target: 500, unit: '人' },
          { id: 'kr6', title: '做成一个系列', current: 0, target: 1, unit: '个' },
        ],
      },
      {
        id: 'g3',
        title: '收入：跑通两条现金流',
        why: '先有第二条腿，才敢说不',
        krs: [
          { id: 'kr7', title: '咨询订单', current: 2, target: 4, unit: '单' },
          { id: 'kr8', title: '产品收入', current: 900, target: 3000, unit: '元' },
          { id: 'kr9', title: '自动化省下的时间', current: 6, target: 10, unit: '小时' },
        ],
      },
    ],
    tasks: [
      { id: 't1', title: '拆解 3 个竞品的工作台信息架构', impact: 3, minutes: 50, goalId: 'g1', createdAt: Date.now() - 5 * HOUR, ...done(4 * HOUR) },
      { id: 't2', title: '把任务看板的状态机写成纯函数', impact: 2, minutes: 45, goalId: 'g1', createdAt: Date.now() - 6 * HOUR, ...done(2 * HOUR) },
      { id: 't3', title: '确定视觉基调：墨黑底 + 朱砂主色', impact: 2, minutes: 30, goalId: 'g1', createdAt: Date.now() - DAY, ...done(DAY) },
      { id: 't4', title: '写下 Q4 三个目标与关键结果', impact: 3, minutes: 40, goalId: null, createdAt: Date.now() - 2 * DAY, ...done(2 * DAY) },
      { id: 't5', title: '实现内容流水线的四个阶段', impact: 3, minutes: 90, goalId: 'g1', status: 'doing', createdAt: Date.now() - 8 * HOUR, doneAt: null },
      { id: 't6', title: '给复盘页接上真实数据面板', impact: 2, minutes: 60, goalId: 'g1', status: 'doing', createdAt: Date.now() - 26 * HOUR, doneAt: null },
      { id: 't7', title: '接入 GitHub Actions 流水线', impact: 3, minutes: 60, goalId: 'g1', status: 'todo', createdAt: Date.now() - 3 * HOUR, doneAt: null },
      { id: 't8', title: '写一篇：一个人怎么用 CI/CD', impact: 2, minutes: 120, goalId: 'g2', status: 'todo', createdAt: Date.now() - 3 * HOUR, doneAt: null },
      { id: 't9', title: '整理杠杆清单：哪些事该交给机器', impact: 2, minutes: 45, goalId: 'g3', status: 'todo', createdAt: Date.now() - 2 * HOUR, doneAt: null },
      { id: 't10', title: '和 3 位独立开发者聊收入结构', impact: 3, minutes: 60, goalId: 'g3', status: 'todo', createdAt: Date.now() - 2 * HOUR, doneAt: null },
      { id: 't11', title: '把习惯数据接进周复盘', impact: 1, minutes: 30, goalId: 'g1', status: 'todo', createdAt: Date.now() - HOUR, doneAt: null },
      { id: 't12', title: '给命令面板加模糊搜索', impact: 2, minutes: 45, goalId: 'g1', status: 'todo', createdAt: Date.now() - HOUR, doneAt: null },
    ],
    content: [
      { id: 'c1', title: '一人公司的操作系统：先把仪表盘做出来', stage: 'published', channel: '公众号', createdAt: Date.now() - 5 * DAY },
      { id: 'c2', title: '我用纯函数管住了一个工作台的状态', stage: 'review', channel: '掘金', createdAt: Date.now() - 3 * DAY },
      { id: 'c3', title: 'CI 不是给大厂用的', stage: 'draft', channel: '公众号', createdAt: Date.now() - 2 * DAY },
      { id: 'c4', title: '超级个体的三个杠杆', stage: 'draft', channel: '视频号', createdAt: Date.now() - DAY },
      { id: 'c5', title: '拆解 Linear 的交互细节', stage: 'idea', channel: '小红书', createdAt: Date.now() - DAY },
      { id: 'c6', title: '为什么我不再装 12 个效率 App', stage: 'idea', channel: '公众号', createdAt: Date.now() - 6 * HOUR },
    ],
    habits: [
      { id: 'h1', name: '深度工作 2 小时', days: [true, true, true, false, true, false, false] },
      { id: 'h2', name: '运动 30 分钟', days: [true, false, true, true, false, true, false] },
      { id: 'h3', name: '阅读 20 页', days: [false, true, true, true, true, false, false] },
      { id: 'h4', name: '晨间不看社媒', days: [true, true, false, true, true, false, false] },
      { id: 'h5', name: '23:30 前睡', days: [true, false, true, false, true, false, false] },
    ],
    review: {
      wins: '把状态层抽成纯函数之后，改功能不再提心吊胆；看板跑通了。',
      blocks: '发布时间被「再改一版视觉」吃掉了两个晚上。',
      next: '下周只做三件事：流水线上线、发一篇 CI/CD 文、约两位开发者聊天。',
      updatedAt: Date.now() - 2 * DAY,
    },
    focus: { seconds: 25 * 60, running: false, sessions: 3 },
  };
}
