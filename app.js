/* ══════════════════════════════════════════
   FLOWBOARD — Full App Logic
   Simulated backend with localStorage + WebSocket emulation
══════════════════════════════════════════ */

'use strict';

// ─── CONSTANTS ───────────────────────────────────────────
const COLORS = { low:'#3DD68C', medium:'#4AACFF', high:'#FFA64D', urgent:'#FF5E7E' };
const LABEL_COLORS = ['#7C6FFF','#FF6EB4','#3DD68C','#FFA64D','#4AACFF','#FF5E7E','#FFDF5D'];
const COL_COLORS = ['#6C63FF','#43B89C','#F5A623','#FF6584','#4A90E2','#7ED321'];

// ─── STATE ────────────────────────────────────────────────
let state = {
  currentUser: null,
  users: [],
  projects: [],
  tasks: [],
  columns: [],
  comments: [],
  notifications: [],
  activity: [],
  currentProjectId: null,
  currentTaskId: null,
  draggedTaskId: null,
};

// ─── PERSISTENCE ─────────────────────────────────────────
function save() {
  localStorage.setItem('flowboard_v2', JSON.stringify({
    users: state.users,
    projects: state.projects,
    tasks: state.tasks,
    columns: state.columns,
    comments: state.comments,
    notifications: state.notifications,
    activity: state.activity,
  }));
}

function load() {
  const raw = localStorage.getItem('flowboard_v2');
  if (raw) {
    const d = JSON.parse(raw);
    state.users = d.users || [];
    state.projects = d.projects || [];
    state.tasks = d.tasks || [];
    state.columns = d.columns || [];
    state.comments = d.comments || [];
    state.notifications = d.notifications || [];
    state.activity = d.activity || [];
  }
  if (!state.users.length) seedData();
}

// ─── SEED DATA ────────────────────────────────────────────
function seedData() {
  const alice = mkUser('Alice Chen', 'alice@demo.com', 'demo123');
  const bob   = mkUser('Bob Torres', 'bob@demo.com', 'demo123');
  const carol = mkUser('Carol Kim', 'carol@demo.com', 'demo123');

  const p1 = mkProject('Website Redesign', 'Rebuild company website', '#6C63FF', alice.id, [alice.id, bob.id, carol.id]);
  const p2 = mkProject('Mobile App MVP', 'Launch iOS/Android app', '#43B89C', bob.id, [bob.id, alice.id]);

  const cols1 = [
    mkColumn('Backlog', p1.id, '#5D6494'),
    mkColumn('To Do', p1.id, '#4AACFF'),
    mkColumn('In Progress', p1.id, '#FFA64D'),
    mkColumn('Done', p1.id, '#3DD68C'),
  ];
  const cols2 = [
    mkColumn('To Do', p2.id, '#4AACFF'),
    mkColumn('In Progress', p2.id, '#FFA64D'),
    mkColumn('QA', p2.id, '#7C6FFF'),
    mkColumn('Done', p2.id, '#3DD68C'),
  ];

  // Tasks for p1
  const t1 = mkTask('Design system audit', cols1[0].id, p1.id, alice.id, alice.id, 'medium', '2026-05-30', ['Design']);
  const t2 = mkTask('Homepage hero section', cols1[1].id, p1.id, bob.id, alice.id, 'high', '2026-05-25', ['Dev','Frontend']);
  const t3 = mkTask('Navigation refactor', cols1[2].id, p1.id, alice.id, alice.id, 'medium', '2026-05-28', ['Dev']);
  const t4 = mkTask('Setup CI/CD pipeline', cols1[3].id, p1.id, carol.id, alice.id, 'low', null, ['DevOps']);
  const t5 = mkTask('Color palette decision', cols1[1].id, p1.id, carol.id, alice.id, 'urgent', '2026-05-23', ['Design']);
  const t6 = mkTask('Copy review & SEO', cols1[0].id, p1.id, alice.id, alice.id, 'low', '2026-06-05', ['Content']);

  // Tasks for p2
  const t7 = mkTask('Auth flow screens', cols2[0].id, p2.id, alice.id, bob.id, 'high', '2026-05-27', ['Design']);
  const t8 = mkTask('API integration', cols2[1].id, p2.id, bob.id, bob.id, 'urgent', '2026-05-24', ['Dev']);
  const t9 = mkTask('Push notifications', cols2[2].id, p2.id, carol.id, bob.id, 'medium', '2026-06-01', ['Dev']);
  const t10 = mkTask('App store submission', cols2[3].id, p2.id, bob.id, bob.id, 'low', null, ['Launch']);

  // Comments
  mkComment(t2.id, alice.id, 'I\'ve started working on the hero wireframes. Check the Figma link in attachments.');
  mkComment(t2.id, bob.id, 'Looks great! I\'ll start implementing once designs are finalized.');
  mkComment(t8.id, bob.id, 'Backend endpoints are ready, testing integration now.');
  mkComment(t5.id, carol.id, 'We need to align with branding team before finalizing.');

  // Checklist items
  t3.checklist = [
    { id: uid(), text: 'Analyze current nav structure', done: true },
    { id: uid(), text: 'Create new component', done: false },
    { id: uid(), text: 'Write unit tests', done: false },
  ];

  // Activity log
  addActivity(alice.id, 'created', 'task', t1.id, t1.title, p1.id);
  addActivity(bob.id, 'commented on', 'task', t2.id, t2.title, p1.id);
  addActivity(carol.id, 'moved', 'task', t9.id, t9.title, p2.id);

  save();
}

// ─── FACTORY HELPERS ──────────────────────────────────────
function uid() { return Math.random().toString(36).substr(2,9) + Date.now().toString(36); }

function mkUser(name, email, password) {
  const u = { id: uid(), name, email, password, avatar: name[0].toUpperCase(), createdAt: Date.now() };
  state.users.push(u);
  return u;
}

function mkProject(name, desc, color, ownerId, memberIds) {
  const p = { id: uid(), name, desc, color, ownerId, memberIds: memberIds || [ownerId], createdAt: Date.now() };
  state.projects.push(p);
  return p;
}

function mkColumn(name, projectId, color) {
  const c = { id: uid(), name, projectId, color, order: state.columns.filter(x => x.projectId === projectId).length };
  state.columns.push(c);
  return c;
}

function mkTask(title, columnId, projectId, assigneeId, reporterId, priority, dueDate, labels) {
  const t = {
    id: uid(), title, columnId, projectId,
    assigneeId: assigneeId || null,
    reporterId: reporterId || null,
    priority: priority || 'medium',
    dueDate: dueDate || null,
    labels: labels || [],
    desc: '',
    checklist: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  state.tasks.push(t);
  return t;
}

function mkComment(taskId, authorId, text) {
  const c = { id: uid(), taskId, authorId, text, createdAt: Date.now() };
  state.comments.push(c);
  return c;
}

function addActivity(userId, action, type, targetId, targetName, projectId) {
  state.activity.unshift({ id: uid(), userId, action, type, targetId, targetName, projectId, time: Date.now() });
  if (state.activity.length > 50) state.activity = state.activity.slice(0, 50);
}

function addNotification(userId, text, icon) {
  const n = { id: uid(), userId, text, icon: icon || 'fa-bell', read: false, time: Date.now() };
  state.notifications.unshift(n);
  return n;
}

// ─── DOM HELPERS ──────────────────────────────────────────
const $ = id => document.getElementById(id);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };

function showToast(text, type = 'success') {
  const icons = { success: 'fa-check-circle', error: 'fa-times-circle', info: 'fa-info-circle' };
  const t = el('div', `toast ${type}`);
  t.innerHTML = `<i class="fa ${icons[type]} toast-icon"></i><span class="toast-text">${text}</span>`;
  $('toast-container').appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, 3000);
}

function showWsTicker(text) {
  const ticker = $('ws-ticker');
  ticker.innerHTML = `<i class="fa fa-bolt"></i> ${text}`;
  ticker.classList.add('show');
  clearTimeout(ticker._t);
  ticker._t = setTimeout(() => ticker.classList.remove('show'), 3500);
}

function timeAgo(ts) {
  const d = Date.now() - ts;
  if (d < 60000) return 'just now';
  if (d < 3600000) return Math.floor(d/60000) + 'm ago';
  if (d < 86400000) return Math.floor(d/3600000) + 'h ago';
  return Math.floor(d/86400000) + 'd ago';
}

function formatDate(str) {
  if (!str) return '';
  const d = new Date(str);
  return d.toLocaleDateString('en-US', { month:'short', day:'numeric' });
}

function dueBadgeClass(dueDate) {
  if (!dueDate) return '';
  const now = new Date(); now.setHours(0,0,0,0);
  const due = new Date(dueDate); due.setHours(0,0,0,0);
  const diff = (due - now) / 86400000;
  if (diff < 0) return 'overdue';
  if (diff <= 2) return 'soon';
  return '';
}

function getUserById(id) { return state.users.find(u => u.id === id); }
function getProjectById(id) { return state.projects.find(p => p.id === id); }
function getTaskById(id) { return state.tasks.find(t => t.id === id); }
function getColumnsForProject(pid) { return state.columns.filter(c => c.projectId === pid).sort((a,b) => a.order - b.order); }
function getTasksForColumn(cid) { return state.tasks.filter(t => t.columnId === cid); }
function getCommentsForTask(tid) { return state.comments.filter(c => c.taskId === tid).sort((a,b) => a.createdAt - b.createdAt); }
function getUserNotifications(uid) { return state.notifications.filter(n => n.userId === uid); }

function avatarColor(userId) {
  const colors = ['#6C63FF','#FF6584','#43B89C','#F5A623','#4A90E2','#FF6EB4'];
  const idx = userId ? userId.charCodeAt(0) % colors.length : 0;
  return colors[idx];
}

function renderAvatar(userId, cls = '') {
  const u = getUserById(userId);
  if (!u) return `<div class="avatar ${cls}" style="background:${avatarColor('')}">?</div>`;
  return `<div class="avatar ${cls}" style="background:${avatarColor(userId)}">${u.avatar}</div>`;
}

// ─── AUTH ─────────────────────────────────────────────────
function initAuth() {
  // Tab toggle
  document.querySelectorAll('.auth-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));
      tab.classList.add('active');
      $(`${tab.dataset.tab}-form`).classList.add('active');
    });
  });

  // Demo buttons
  document.querySelectorAll('.demo-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      $('login-email').value = btn.dataset.email;
      $('login-password').value = btn.dataset.pass;
    });
  });

  $('login-btn').addEventListener('click', () => {
    const email = $('login-email').value.trim();
    const pass = $('login-password').value;
    const user = state.users.find(u => u.email === email && u.password === pass);
    if (!user) { $('login-error').textContent = 'Invalid email or password.'; return; }
    $('login-error').textContent = '';
    loginUser(user);
  });

  $('register-btn').addEventListener('click', () => {
    const name = $('reg-name').value.trim();
    const email = $('reg-email').value.trim();
    const pass = $('reg-password').value;
    $('reg-error').textContent = '';
    if (!name || !email || !pass) { $('reg-error').textContent = 'All fields are required.'; return; }
    if (pass.length < 6) { $('reg-error').textContent = 'Password must be at least 6 characters.'; return; }
    if (state.users.find(u => u.email === email)) { $('reg-error').textContent = 'Email already registered.'; return; }
    const user = mkUser(name, email, pass);
    save();
    loginUser(user);
  });

  $('logout-btn').addEventListener('click', () => {
    state.currentUser = null;
    state.currentProjectId = null;
    showScreen('auth-screen');
    showToast('Signed out', 'info');
  });

  // Enter key
  $('login-password').addEventListener('keydown', e => { if (e.key === 'Enter') $('login-btn').click(); });
  $('reg-password').addEventListener('keydown', e => { if (e.key === 'Enter') $('register-btn').click(); });
}

function loginUser(user) {
  state.currentUser = user;
  showScreen('app-screen');
  renderSidebar();
  showView('dashboard');
  startWebSocketSimulation();
  showToast(`Welcome back, ${user.name.split(' ')[0]}!`);
}

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  $(id).classList.add('active');
}

// ─── NAVIGATION ───────────────────────────────────────────
function showView(viewName, projectId = null) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.querySelectorAll('.project-nav-item').forEach(n => n.classList.remove('active'));

  if (viewName === 'board' && projectId) {
    state.currentProjectId = projectId;
    $('view-board').classList.add('active');
    const proj = getProjectById(projectId);
    $('page-title').textContent = proj ? proj.name : 'Board';
    document.querySelector(`.project-nav-item[data-id="${projectId}"]`)?.classList.add('active');
    renderBoard(projectId);
  } else {
    $(`view-${viewName}`)?.classList.add('active');
    document.querySelector(`.nav-item[data-view="${viewName}"]`)?.classList.add('active');
    const titles = { dashboard:'Dashboard', 'my-tasks':'My Tasks', notifications:'Notifications' };
    $('page-title').textContent = titles[viewName] || 'FlowBoard';
    if (viewName === 'dashboard') renderDashboard();
    if (viewName === 'my-tasks') renderMyTasks();
    if (viewName === 'notifications') renderNotifications();
  }
}

// ─── SIDEBAR ──────────────────────────────────────────────
function renderSidebar() {
  const u = state.currentUser;
  $('sidebar-avatar').textContent = u.avatar;
  $('sidebar-avatar').style.background = avatarColor(u.id);
  $('sidebar-username').textContent = u.name.split(' ')[0];

  // Projects
  const list = $('sidebar-projects');
  list.innerHTML = '';
  state.projects.filter(p => p.memberIds.includes(u.id)).forEach(p => {
    const btn = el('button', 'project-nav-item');
    btn.dataset.id = p.id;
    btn.innerHTML = `<div class="proj-dot" style="background:${p.color}"></div><span>${p.name}</span>`;
    btn.addEventListener('click', () => showView('board', p.id));
    list.appendChild(btn);
  });

  // Team
  const team = $('sidebar-team');
  team.innerHTML = '';
  state.users.slice(0,8).forEach(u2 => {
    const item = el('div', 'team-member-item');
    item.innerHTML = `${renderAvatar(u2.id,'xs')}<span class="name">${u2.name.split(' ')[0]}</span><div class="online-badge" title="Online"></div>`;
    team.appendChild(item);
  });

  updateNotifBadge();
}

function updateNotifBadge() {
  if (!state.currentUser) return;
  const unread = getUserNotifications(state.currentUser.id).filter(n => !n.read).length;
  const badge = $('notif-badge');
  badge.textContent = unread;
  unread > 0 ? badge.classList.add('show') : badge.classList.remove('show');
}

// ─── DASHBOARD ────────────────────────────────────────────
function renderDashboard() {
  const u = state.currentUser;
  const myProjects = state.projects.filter(p => p.memberIds.includes(u.id));
  const myTasks = state.tasks.filter(t => t.assigneeId === u.id);
  const myDone = myTasks.filter(t => {
    const col = state.columns.find(c => c.id === t.columnId);
    return col && col.name.toLowerCase().includes('done');
  });

  // Stats
  const statsEl = $('dashboard-stats');
  const stats = [
    { icon:'fa-folder', num: myProjects.length, label:'Projects', color:'#7C6FFF' },
    { icon:'fa-tasks', num: myTasks.length, label:'Assigned Tasks', color:'#4AACFF' },
    { icon:'fa-check-circle', num: myDone.length, label:'Completed', color:'#3DD68C' },
    { icon:'fa-bell', num: getUserNotifications(u.id).filter(n=>!n.read).length, label:'Notifications', color:'#FFA64D' },
  ];
  statsEl.innerHTML = stats.map(s => `
    <div class="stat-card" style="--stat-color:${s.color}">
      <div class="stat-icon"><i class="fa ${s.icon}"></i></div>
      <div><div class="stat-num">${s.num}</div><div class="stat-label">${s.label}</div></div>
    </div>`).join('');

  // Activity
  const feed = $('activity-feed');
  const recentActivity = state.activity.slice(0, 8);
  if (!recentActivity.length) { feed.innerHTML = '<p class="empty-state">No recent activity.</p>'; }
  else feed.innerHTML = recentActivity.map(a => {
    const actor = getUserById(a.userId);
    const proj = getProjectById(a.projectId);
    return `<div class="activity-item">
      ${renderAvatar(a.userId,'xs')}
      <div class="activity-content">
        <div><strong>${actor?.name||'Someone'}</strong> ${a.action} <em>${a.targetName}</em>${proj ? ` in <strong>${proj.name}</strong>` : ''}</div>
        <div class="activity-time">${timeAgo(a.time)}</div>
      </div>
    </div>`;
  }).join('');

  // Deadlines
  const dlList = $('deadline-list');
  const upcoming = state.tasks
    .filter(t => t.assigneeId === u.id && t.dueDate)
    .sort((a,b) => new Date(a.dueDate) - new Date(b.dueDate))
    .slice(0, 6);

  if (!upcoming.length) { dlList.innerHTML = '<p class="empty-state">No upcoming deadlines.</p>'; }
  else dlList.innerHTML = upcoming.map(t => {
    const proj = getProjectById(t.projectId);
    const cls = dueBadgeClass(t.dueDate);
    return `<div class="deadline-item">
      <div class="priority-dot priority-${t.priority}" title="${t.priority}"></div>
      <div class="deadline-info">
        <div class="deadline-name">${t.title}</div>
        <div class="deadline-project">${proj?.name||''}</div>
      </div>
      <div class="deadline-date ${cls}">${formatDate(t.dueDate)}</div>
    </div>`;
  }).join('');
}

// ─── MY TASKS ─────────────────────────────────────────────
let taskFilter = 'all';

function renderMyTasks() {
  const u = state.currentUser;
  let tasks = state.tasks.filter(t => t.assigneeId === u.id);

  if (taskFilter !== 'all') {
    tasks = tasks.filter(t => {
      const col = state.columns.find(c => c.id === t.columnId);
      if (!col) return false;
      const name = col.name.toLowerCase();
      if (taskFilter === 'done') return name.includes('done');
      if (taskFilter === 'in-progress') return name.includes('progress');
      if (taskFilter === 'todo') return name.includes('to do') || name.includes('todo') || name.includes('backlog');
      return true;
    });
  }

  const container = $('my-tasks-list');
  if (!tasks.length) { container.innerHTML = '<p class="empty-state" style="text-align:left;">No tasks found.</p>'; return; }

  container.innerHTML = tasks.map(t => {
    const proj = getProjectById(t.projectId);
    const col = state.columns.find(c => c.id === t.columnId);
    const isDone = col?.name?.toLowerCase().includes('done');
    const cls = dueBadgeClass(t.dueDate);
    return `<div class="task-list-item ${isDone?'done':''}" data-taskid="${t.id}" onclick="openTaskDetail('${t.id}')">
      <div class="task-check">${isDone ? '<i class="fa fa-check" style="color:#fff;font-size:10px;margin:3px auto;display:block;text-align:center"></i>':''}</div>
      <div class="task-list-info" style="flex:1;min-width:0">
        <div class="task-list-title">${t.title}</div>
        <div class="task-list-project">${proj?.name||''} • ${col?.name||''}</div>
      </div>
      <div class="priority-dot priority-${t.priority}" title="${t.priority}"></div>
      ${t.dueDate ? `<div class="due-date-badge ${cls}">${formatDate(t.dueDate)}</div>` : ''}
    </div>`;
  }).join('');
}

// ─── NOTIFICATIONS ────────────────────────────────────────
function renderNotifications() {
  const notifs = getUserNotifications(state.currentUser.id);
  const list = $('notif-list');
  if (!notifs.length) { list.innerHTML = '<p class="empty-state">You\'re all caught up!</p>'; return; }
  list.innerHTML = notifs.map(n => `
    <div class="notif-item ${n.read?'':'unread'}">
      <i class="fa ${n.icon} notif-icon" style="color:${n.read?'var(--text3)':'var(--accent)'}"></i>
      <div class="notif-content">
        <div class="notif-text">${n.text}</div>
        <div class="notif-time">${timeAgo(n.time)}</div>
      </div>
    </div>`).join('');

  // Mark all read
  state.notifications.filter(n => n.userId === state.currentUser.id).forEach(n => n.read = true);
  save(); updateNotifBadge();
}

// ─── PROJECT BOARD ────────────────────────────────────────
function renderBoard(projectId) {
  const proj = getProjectById(projectId);
  if (!proj) return;

  // Header
  $('board-title').textContent = proj.name;
  $('board-color-dot').style.background = proj.color;
  $('board-meta').textContent = `${proj.memberIds.length} member${proj.memberIds.length!==1?'s':''}`;

  // Members display
  const membersEl = $('board-members-display');
  membersEl.innerHTML = proj.memberIds.slice(0,4).map(uid => renderAvatar(uid)).join('');

  // Columns
  const canvas = $('board-canvas');
  canvas.innerHTML = '';

  const columns = getColumnsForProject(projectId);
  columns.forEach(col => canvas.appendChild(renderColumn(col)));

  // Add column placeholder
  const addBtn = el('div','kanban-column add-column-placeholder');
  addBtn.style.cssText = 'background:transparent;border:2px dashed var(--border2);cursor:pointer;display:grid;place-items:center;min-height:120px;';
  addBtn.innerHTML = `<div style="text-align:center;color:var(--text3)"><i class="fa fa-plus" style="font-size:20px;margin-bottom:8px"></i><div style="font-size:12px">Add Column</div></div>`;
  addBtn.addEventListener('click', () => openModal('modal-add-column'));
  canvas.appendChild(addBtn);
}

function renderColumn(col) {
  const tasks = getTasksForColumn(col.id);
  const wrap = el('div','kanban-column');
  wrap.dataset.colid = col.id;

  wrap.innerHTML = `
    <div class="column-header">
      <div class="column-dot" style="background:${col.color}"></div>
      <div class="column-title" contenteditable="true" spellcheck="false">${col.name}</div>
      <div class="column-count">${tasks.length}</div>
      <button class="icon-btn col-delete-btn" title="Delete column" onclick="deleteColumn('${col.id}')"><i class="fa fa-trash" style="font-size:11px"></i></button>
    </div>
    <div class="task-list" id="col-${col.id}"></div>
    <button class="add-task-btn" onclick="showInlineAddTask('${col.id}')"><i class="fa fa-plus"></i> Add task</button>`;

  // Title edit
  const titleEl = wrap.querySelector('.column-title');
  titleEl.addEventListener('blur', () => {
    col.name = titleEl.textContent.trim() || col.name;
    save();
    showToast('Column renamed');
  });
  titleEl.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); titleEl.blur(); }});

  const taskList = wrap.querySelector(`#col-${col.id}`);
  tasks.forEach(t => taskList.appendChild(renderTaskCard(t)));
  setupDrop(taskList, col.id);

  return wrap;
}

function renderTaskCard(task) {
  const card = el('div','task-card');
  card.dataset.taskid = task.id;
  card.draggable = true;

  const assignee = getUserById(task.assigneeId);
  const commentCount = state.comments.filter(c => c.taskId === task.id).length;
  const dueCls = dueBadgeClass(task.dueDate);
  const hasChecklist = task.checklist?.length > 0;
  const doneChecks = task.checklist?.filter(c => c.done).length || 0;

  card.innerHTML = `
    ${task.labels?.length ? `<div class="task-card-labels">${task.labels.map((l,i) => `<span class="task-label" style="background:${LABEL_COLORS[i%LABEL_COLORS.length]}22;color:${LABEL_COLORS[i%LABEL_COLORS.length]}">${l}</span>`).join('')}</div>` : ''}
    <div class="task-card-title">${task.title}</div>
    <div class="task-card-footer">
      <div class="task-card-meta">
        <div class="priority-dot priority-${task.priority}" title="Priority: ${task.priority}"></div>
        ${commentCount ? `<div class="task-meta-item"><i class="fa fa-comment"></i>${commentCount}</div>` : ''}
        ${hasChecklist ? `<div class="task-meta-item"><i class="fa fa-check-square"></i>${doneChecks}/${task.checklist.length}</div>` : ''}
        ${task.dueDate ? `<div class="due-date-badge ${dueCls}">${formatDate(task.dueDate)}</div>` : ''}
      </div>
      ${assignee ? `<div class="task-assignee-avatar" title="${assignee.name}" style="background:${avatarColor(assignee.id)}">${assignee.avatar}</div>` : ''}
    </div>`;

  card.addEventListener('click', () => openTaskDetail(task.id));
  card.addEventListener('dragstart', e => {
    state.draggedTaskId = task.id;
    card.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
  });
  card.addEventListener('dragend', () => { card.classList.remove('dragging'); state.draggedTaskId = null; });

  return card;
}

function setupDrop(list, colId) {
  list.addEventListener('dragover', e => { e.preventDefault(); list.classList.add('drag-over'); });
  list.addEventListener('dragleave', () => list.classList.remove('drag-over'));
  list.addEventListener('drop', e => {
    e.preventDefault();
    list.classList.remove('drag-over');
    if (!state.draggedTaskId) return;
    const task = getTaskById(state.draggedTaskId);
    if (!task) return;
    const oldCol = state.columns.find(c => c.id === task.columnId);
    task.columnId = colId;
    task.updatedAt = Date.now();
    save();
    addActivity(state.currentUser.id, 'moved', 'task', task.id, task.title, task.projectId);
    renderBoard(state.currentProjectId);
    const newCol = state.columns.find(c => c.id === colId);
    showWsTicker(`${state.currentUser.name.split(' ')[0]} moved "${task.title.slice(0,24)}" → ${newCol?.name}`);
    save();
  });
}

// ─── INLINE ADD TASK ─────────────────────────────────────
function showInlineAddTask(colId) {
  const colEl = document.getElementById(`col-${colId}`);
  if (colEl.querySelector('.inline-add-task')) return;

  const wrap = el('div','inline-add-task');
  wrap.innerHTML = `
    <input type="text" placeholder="Task name…" id="inline-task-input-${colId}" />
    <div class="inline-add-task-actions">
      <button class="btn-primary sm" onclick="commitInlineTask('${colId}')">Add</button>
      <button class="btn-ghost" onclick="this.closest('.inline-add-task').remove()">Cancel</button>
    </div>`;
  colEl.appendChild(wrap);
  wrap.querySelector('input').focus();
  wrap.querySelector('input').addEventListener('keydown', e => {
    if (e.key === 'Enter') commitInlineTask(colId);
    if (e.key === 'Escape') wrap.remove();
  });
}

function commitInlineTask(colId) {
  const input = document.getElementById(`inline-task-input-${colId}`);
  if (!input) return;
  const title = input.value.trim();
  if (!title) return;
  const col = state.columns.find(c => c.id === colId);
  if (!col) return;
  const task = mkTask(title, colId, col.projectId, state.currentUser.id, state.currentUser.id, 'medium', null, []);
  save();
  addActivity(state.currentUser.id, 'created', 'task', task.id, task.title, col.projectId);

  // Notify project members
  const proj = getProjectById(col.projectId);
  if (proj) proj.memberIds.filter(id => id !== state.currentUser.id).forEach(uid => {
    addNotification(uid, `<strong>${state.currentUser.name}</strong> added "${task.title}" in <strong>${proj.name}</strong>`, 'fa-plus-circle');
  });
  save();
  updateNotifBadge();
  renderBoard(state.currentProjectId);
  showWsTicker(`New task "${title.slice(0,24)}" created`);
  showToast('Task created!');
}

// ─── TASK DETAIL MODAL ────────────────────────────────────
function openTaskDetail(taskId) {
  const task = getTaskById(taskId);
  if (!task) return;
  state.currentTaskId = taskId;

  const col = state.columns.find(c => c.id === task.columnId);
  $('task-modal-status').textContent = col?.name || '';
  $('task-modal-title').textContent = task.title;
  $('task-modal-desc').value = task.desc || '';
  $('task-due-date').value = task.dueDate || '';

  // Priority
  $('task-priority').value = task.priority || 'medium';

  // Assignee dropdown
  const assigneeEl = $('task-assignee');
  const proj = getProjectById(task.projectId);
  const members = proj ? proj.memberIds.map(id => getUserById(id)).filter(Boolean) : state.users;
  assigneeEl.innerHTML = '<option value="">Unassigned</option>' + members.map(u => `<option value="${u.id}" ${task.assigneeId===u.id?'selected':''}>${u.name}</option>`).join('');

  // Labels
  renderTaskLabels(task);

  // Checklist
  renderChecklist(task);

  // Comments
  renderComments(taskId);

  // Comment avatar
  $('comment-avatar').textContent = state.currentUser.avatar;
  $('comment-avatar').style.background = avatarColor(state.currentUser.id);

  openModal('modal-task-detail');
}

function renderTaskLabels(task) {
  const container = $('task-labels');
  container.innerHTML = (task.labels||[]).map((l,i) => `
    <span class="label-tag" style="background:${LABEL_COLORS[i%LABEL_COLORS.length]}22;color:${LABEL_COLORS[i%LABEL_COLORS.length]}" onclick="removeLabel('${task.id}',${i})">${l} ×</span>
  `).join('');
}

function removeLabel(taskId, idx) {
  const task = getTaskById(taskId);
  if (!task) return;
  task.labels.splice(idx, 1);
  renderTaskLabels(task);
}

function renderChecklist(task) {
  const list = $('task-checklist');
  list.innerHTML = (task.checklist||[]).map(item => `
    <div class="checklist-item ${item.done?'checked':''}" data-cid="${item.id}">
      <input type="checkbox" id="chk-${item.id}" ${item.done?'checked':''} onchange="toggleCheck('${task.id}','${item.id}')">
      <label for="chk-${item.id}">${item.text}</label>
      <button class="remove-check" onclick="removeCheck('${task.id}','${item.id}')"><i class="fa fa-times"></i></button>
    </div>`).join('');
}

function toggleCheck(taskId, checkId) {
  const task = getTaskById(taskId);
  const item = task?.checklist?.find(c => c.id === checkId);
  if (item) { item.done = !item.done; renderChecklist(task); }
}

function removeCheck(taskId, checkId) {
  const task = getTaskById(taskId);
  if (!task) return;
  task.checklist = task.checklist.filter(c => c.id !== checkId);
  renderChecklist(task);
}

function renderComments(taskId) {
  const comments = getCommentsForTask(taskId);
  $('comment-count').textContent = comments.length || '';
  const list = $('comments-list');
  if (!comments.length) { list.innerHTML = '<p style="color:var(--text3);font-size:13px;padding:8px 0">No comments yet. Start the conversation!</p>'; return; }
  list.innerHTML = comments.map(c => {
    const author = getUserById(c.authorId);
    return `<div class="comment-item">
      ${renderAvatar(c.authorId,'sm')}
      <div class="comment-body">
        <div class="comment-header">
          <span class="comment-author">${author?.name||'Unknown'}</span>
          <span class="comment-time">${timeAgo(c.createdAt)}</span>
        </div>
        <div class="comment-text">${c.text}</div>
      </div>
    </div>`;
  }).join('');
  list.scrollTop = list.scrollHeight;
}

function saveTaskDetail() {
  const task = getTaskById(state.currentTaskId);
  if (!task) return;
  task.title = $('task-modal-title').textContent.trim() || task.title;
  task.desc = $('task-modal-desc').value;
  task.assigneeId = $('task-assignee').value || null;
  task.priority = $('task-priority').value;
  task.dueDate = $('task-due-date').value || null;
  task.updatedAt = Date.now();
  save();
  addActivity(state.currentUser.id, 'updated', 'task', task.id, task.title, task.projectId);

  // Notify assignee
  if (task.assigneeId && task.assigneeId !== state.currentUser.id) {
    addNotification(task.assigneeId, `<strong>${state.currentUser.name}</strong> updated task <strong>"${task.title}"</strong>`, 'fa-edit');
    save();
  }
  updateNotifBadge();
  closeAllModals();
  renderBoard(state.currentProjectId);
  showToast('Task saved!');
  showWsTicker(`Task "${task.title.slice(0,24)}" updated`);
}

function deleteCurrentTask() {
  if (!state.currentTaskId) return;
  if (!confirm('Delete this task?')) return;
  const task = getTaskById(state.currentTaskId);
  state.tasks = state.tasks.filter(t => t.id !== state.currentTaskId);
  state.comments = state.comments.filter(c => c.taskId !== state.currentTaskId);
  save();
  closeAllModals();
  renderBoard(state.currentProjectId);
  showToast('Task deleted', 'info');
}

function postComment() {
  const text = $('comment-input').value.trim();
  if (!text || !state.currentTaskId) return;
  const c = mkComment(state.currentTaskId, state.currentUser.id, text);
  $('comment-input').value = '';
  save();
  renderComments(state.currentTaskId);

  // Notify task participants
  const task = getTaskById(state.currentTaskId);
  if (task && task.assigneeId && task.assigneeId !== state.currentUser.id) {
    addNotification(task.assigneeId, `<strong>${state.currentUser.name}</strong> commented on <strong>"${task.title}"</strong>: "${text.slice(0,40)}${text.length>40?'…':''}"`, 'fa-comment');
    save();
  }
  updateNotifBadge();
  showWsTicker(`${state.currentUser.name.split(' ')[0]} commented on "${task?.title?.slice(0,20)||'task'}"`);
}

// ─── COLUMN OPERATIONS ────────────────────────────────────
function createColumn() {
  const name = $('new-col-name').value.trim();
  if (!name || !state.currentProjectId) return;
  const color = COL_COLORS[state.columns.filter(c=>c.projectId===state.currentProjectId).length % COL_COLORS.length];
  mkColumn(name, state.currentProjectId, color);
  save();
  closeAllModals();
  renderBoard(state.currentProjectId);
  $('new-col-name').value = '';
  showToast(`Column "${name}" added!`);
}

function deleteColumn(colId) {
  const col = state.columns.find(c => c.id === colId);
  if (!col) return;
  const taskCount = getTasksForColumn(colId).length;
  if (taskCount > 0 && !confirm(`This column has ${taskCount} task(s). Delete anyway?`)) return;
  state.columns = state.columns.filter(c => c.id !== colId);
  state.tasks = state.tasks.filter(t => t.columnId !== colId);
  save();
  renderBoard(state.currentProjectId);
  showToast('Column removed', 'info');
}

// ─── PROJECT OPERATIONS ───────────────────────────────────
let selectedProjColor = '#6C63FF';

function createProject() {
  const name = $('new-proj-name').value.trim();
  const desc = $('new-proj-desc').value.trim();
  if (!name) { showToast('Project name required', 'error'); return; }

  const proj = mkProject(name, desc, selectedProjColor, state.currentUser.id, [state.currentUser.id]);

  // Default columns
  mkColumn('To Do', proj.id, '#4AACFF');
  mkColumn('In Progress', proj.id, '#FFA64D');
  mkColumn('Done', proj.id, '#3DD68C');
  save();

  closeAllModals();
  $('new-proj-name').value = '';
  $('new-proj-desc').value = '';
  renderSidebar();
  showView('board', proj.id);
  showToast(`Project "${name}" created!`);
}

// ─── MEMBERS MODAL ────────────────────────────────────────
function openMembersModal() {
  if (!state.currentProjectId) return;
  renderCurrentMembers();
  openModal('modal-members');
}

function renderCurrentMembers() {
  const proj = getProjectById(state.currentProjectId);
  if (!proj) return;
  const container = $('current-members-list');
  container.innerHTML = `<h4>Current Members (${proj.memberIds.length})</h4>` +
    proj.memberIds.map(id => {
      const u = getUserById(id);
      if (!u) return '';
      return `<div class="member-row">
        ${renderAvatar(id,'xs')}
        <div style="flex:1">
          <div class="name">${u.name}</div>
          <div class="email">${u.email}</div>
        </div>
        <div class="member-role">${id === proj.ownerId ? 'Owner' : 'Member'}</div>
        ${id !== proj.ownerId && state.currentUser.id === proj.ownerId ?
          `<button class="icon-btn" onclick="removeMember('${id}')" title="Remove"><i class="fa fa-times" style="font-size:11px"></i></button>` : ''}
      </div>`;
    }).join('');
}

function searchMembers() {
  const query = $('member-search').value.toLowerCase().trim();
  const proj = getProjectById(state.currentProjectId);
  if (!query || !proj) { $('member-suggestions').classList.remove('show'); return; }

  const matches = state.users.filter(u =>
    !proj.memberIds.includes(u.id) &&
    (u.name.toLowerCase().includes(query) || u.email.toLowerCase().includes(query))
  ).slice(0, 5);

  const sugg = $('member-suggestions');
  if (!matches.length) { sugg.classList.remove('show'); return; }

  sugg.innerHTML = matches.map(u => `
    <div class="member-suggestion-item" onclick="addMemberToProject('${u.id}')">
      ${renderAvatar(u.id,'xs')}
      <div><div style="font-size:13px;font-weight:500">${u.name}</div><div style="font-size:11px;color:var(--text3)">${u.email}</div></div>
    </div>`).join('');
  sugg.classList.add('show');
}

function addMemberToProject(userId) {
  const proj = getProjectById(state.currentProjectId);
  if (!proj || proj.memberIds.includes(userId)) return;
  proj.memberIds.push(userId);
  save();
  $('member-suggestions').classList.remove('show');
  $('member-search').value = '';
  renderCurrentMembers();
  renderSidebar();
  const u = getUserById(userId);
  addNotification(userId, `<strong>${state.currentUser.name}</strong> added you to project <strong>"${proj.name}"</strong>`, 'fa-user-plus');
  save(); updateNotifBadge();
  showToast(`${u?.name} added to project!`);
  renderBoard(state.currentProjectId);
}

function removeMember(userId) {
  const proj = getProjectById(state.currentProjectId);
  if (!proj) return;
  proj.memberIds = proj.memberIds.filter(id => id !== userId);
  save();
  renderCurrentMembers();
  showToast('Member removed', 'info');
}

// ─── MODALS ───────────────────────────────────────────────
function openModal(id) {
  $(id).classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeAllModals() {
  document.querySelectorAll('.modal-overlay').forEach(m => m.classList.remove('active'));
  document.body.style.overflow = '';
}

// ─── SEARCH ───────────────────────────────────────────────
function initSearch() {
  $('global-search').addEventListener('input', e => {
    const q = e.target.value.trim().toLowerCase();
    if (!q) return;
    const results = state.tasks.filter(t => t.title.toLowerCase().includes(q));
    if (results.length) {
      const t = results[0];
      showToast(`Found: "${t.title.slice(0,30)}" — click to open`, 'info');
    }
  });
  $('global-search').addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      const q = e.target.value.trim().toLowerCase();
      if (!q) return;
      const result = state.tasks.find(t => t.title.toLowerCase().includes(q));
      if (result) { e.target.value = ''; openTaskDetail(result.id); }
    }
  });
}

// ─── WEBSOCKET SIMULATION ─────────────────────────────────
const WS_EVENTS = [
  (users, proj) => `${users[0]?.name?.split(' ')[0] || 'Someone'} is viewing ${proj?.name || 'a project'}`,
  (users, proj) => `${users[1]?.name?.split(' ')[0] || 'A user'} updated a task in ${proj?.name || 'the project'}`,
  (users) => `${users[0]?.name?.split(' ')[0] || 'Teammate'} came online`,
  (users, proj) => `New comment added in ${proj?.name || 'a project'}`,
  (users) => `${users[2]?.name?.split(' ')[0] || 'Carol'} completed a task 🎉`,
];

function startWebSocketSimulation() {
  // Show occasional "live" events to simulate real-time
  setInterval(() => {
    if (!state.currentUser || Math.random() > 0.4) return;
    const proj = state.projects[Math.floor(Math.random() * state.projects.length)];
    const msg = WS_EVENTS[Math.floor(Math.random() * WS_EVENTS.length)](state.users, proj);
    showWsTicker(msg);

    // Occasionally push a notification to current user
    if (Math.random() > 0.7) {
      const randUser = state.users.find(u => u.id !== state.currentUser.id);
      if (randUser && proj) {
        addNotification(state.currentUser.id,
          `<strong>${randUser.name}</strong> made changes in <strong>${proj.name}</strong>`,
          'fa-bolt');
        save();
        updateNotifBadge();
      }
    }
  }, 12000);
}

// ─── INIT ─────────────────────────────────────────────────
function init() {
  load();
  initAuth();
  initSearch();
  initModalEvents();
  initNavEvents();
}

function initNavEvents() {
  // Nav items
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => showView(btn.dataset.view));
  });

  // Filter buttons
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      taskFilter = btn.dataset.filter;
      renderMyTasks();
    });
  });

  // New project
  $('new-project-btn').addEventListener('click', () => openModal('modal-new-project'));
  $('add-column-btn').addEventListener('click', () => openModal('modal-add-column'));
  $('manage-members-btn').addEventListener('click', openMembersModal);

  // Mobile sidebar
  $('mobile-menu-btn').addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('open');
  });

  // Clear notifs
  $('clear-notifs').addEventListener('click', () => {
    state.notifications.filter(n => n.userId === state.currentUser.id).forEach(n => n.read = true);
    save(); updateNotifBadge(); renderNotifications();
  });
}

function initModalEvents() {
  // Close buttons
  document.querySelectorAll('.modal-close, .modal-cancel').forEach(btn => {
    btn.addEventListener('click', closeAllModals);
  });

  // Click outside
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', e => { if (e.target === overlay) closeAllModals(); });
  });

  // Color picker
  document.querySelectorAll('.color-swatch').forEach(sw => {
    sw.addEventListener('click', () => {
      document.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('selected'));
      sw.classList.add('selected');
      selectedProjColor = sw.dataset.color;
    });
  });

  // Create project
  $('create-project-btn').addEventListener('click', createProject);
  $('new-proj-name').addEventListener('keydown', e => { if (e.key === 'Enter') createProject(); });

  // Create column
  $('create-column-btn').addEventListener('click', createColumn);
  $('new-col-name').addEventListener('keydown', e => { if (e.key === 'Enter') createColumn(); });

  // Task detail
  $('save-task-btn').addEventListener('click', saveTaskDetail);
  $('delete-task-btn').addEventListener('click', deleteCurrentTask);

  // Comments
  $('post-comment-btn').addEventListener('click', postComment);
  $('comment-input').addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.ctrlKey) postComment();
  });

  // Checklist add
  $('add-checklist-btn').addEventListener('click', addChecklistItem);
  $('checklist-input').addEventListener('keydown', e => { if (e.key === 'Enter') addChecklistItem(); });

  // Labels
  $('label-input').addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      const text = $('label-input').value.trim();
      if (!text || !state.currentTaskId) return;
      const task = getTaskById(state.currentTaskId);
      if (!task.labels) task.labels = [];
      if (!task.labels.includes(text)) task.labels.push(text);
      $('label-input').value = '';
      renderTaskLabels(task);
    }
  });

  // Members search
  $('member-search').addEventListener('input', searchMembers);
  $('add-member-btn').addEventListener('click', () => {
    const query = $('member-search').value.toLowerCase();
    const proj = getProjectById(state.currentProjectId);
    const match = state.users.find(u => !proj?.memberIds.includes(u.id) && (u.name.toLowerCase().includes(query) || u.email.toLowerCase().includes(query)));
    if (match) addMemberToProject(match.id);
  });
}

function addChecklistItem() {
  const text = $('checklist-input').value.trim();
  if (!text || !state.currentTaskId) return;
  const task = getTaskById(state.currentTaskId);
  if (!task.checklist) task.checklist = [];
  task.checklist.push({ id: uid(), text, done: false });
  $('checklist-input').value = '';
  renderChecklist(task);
}

// Expose for inline onclick handlers
window.openTaskDetail = openTaskDetail;
window.showInlineAddTask = showInlineAddTask;
window.commitInlineTask = commitInlineTask;
window.deleteColumn = deleteColumn;
window.toggleCheck = toggleCheck;
window.removeCheck = removeCheck;
window.removeLabel = removeLabel;
window.addMemberToProject = addMemberToProject;
window.removeMember = removeMember;

// Start
document.addEventListener('DOMContentLoaded', init);
