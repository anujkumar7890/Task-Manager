// ===== Dashboard =====
async function renderDashboard() {
  document.getElementById('topbar-title').textContent = 'Dashboard';
  document.getElementById('topbar-actions').innerHTML = '';
  const el = document.getElementById('content-area');
  el.innerHTML = `<div class="empty-state"><div class="empty-icon">⏳</div><div class="empty-title">Loading dashboard...</div></div>`;

  try {
    const [projectsData, tasksData] = await Promise.all([
      API.get('/projects'),
      API.get('/tasks/my'),
    ]);
    const projects = projectsData.projects || [];
    const tasks = tasksData.tasks || [];
    const today = new Date().toDateString();

    const totalProjects = projects.length;
    const totalTasks = tasks.length;
    const doneTasks = tasks.filter(t => t.status === 'done').length;
    const overdueTasks = tasks.filter(t => isOverdue(t.dueDate, t.status)).length;
    const inProgressTasks = tasks.filter(t => t.status === 'in-progress').length;

    el.innerHTML = `
      <div class="stats-grid">
        ${statCard('📁', totalProjects, 'Total Projects', '#6366f1')}
        ${statCard('📋', totalTasks, 'My Tasks', '#8b5cf6')}
        ${statCard('✅', doneTasks, 'Completed', '#22c55e')}
        ${statCard('🔥', inProgressTasks, 'In Progress', '#f59e0b')}
        ${statCard('⚠️', overdueTasks, 'Overdue', '#ef4444')}
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-bottom:24px">
        <div>
          <div class="section-header">
            <span class="section-title">Recent Projects</span>
            <button class="btn btn-secondary btn-sm" onclick="navigate('projects')">View All</button>
          </div>
          ${projects.length === 0
            ? `<div class="empty-state" style="padding:30px"><div class="empty-icon">📁</div><div class="empty-title">No projects yet</div></div>`
            : projects.slice(0, 5).map(p => projectRow(p)).join('')}
        </div>
        <div>
          <div class="section-header">
            <span class="section-title">My Tasks</span>
            <button class="btn btn-secondary btn-sm" onclick="navigate('tasks')">View All</button>
          </div>
          ${tasks.length === 0
            ? `<div class="empty-state" style="padding:30px"><div class="empty-icon">✅</div><div class="empty-title">No tasks assigned</div></div>`
            : `<div class="task-list">${tasks.slice(0, 6).map(t => taskRow(t)).join('')}</div>`}
        </div>
      </div>
    `;
  } catch (err) {
    el.innerHTML = `<div class="empty-state"><div class="empty-icon">❌</div><div class="empty-title">Failed to load dashboard</div><div class="empty-desc">${err.message}</div></div>`;
  }
}

function statCard(icon, value, label, color) {
  return `
    <div class="stat-card" style="--card-color:${color}">
      <div class="stat-icon">${icon}</div>
      <div class="stat-value">${value}</div>
      <div class="stat-label">${label}</div>
    </div>`;
}

function projectRow(p) {
  const pct = taskProgress(p.tasks);
  return `
    <div class="project-card" style="--project-color:${p.color || '#6366f1'};margin-bottom:10px" onclick="navigate('project-detail', '${p.id}')">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
        <div class="project-name">${p.name}</div>
        ${badge(p.status, `badge-${p.status}`)}
      </div>
      <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
      <div class="progress-text">${pct}% complete · ${(p.tasks||[]).length} tasks</div>
    </div>`;
}

function taskRow(t) {
  const overdue = isOverdue(t.dueDate, t.status);
  return `
    <div class="task-item ${overdue ? 'overdue' : ''}">
      <div class="task-check ${t.status === 'done' ? 'done' : ''}">
        ${t.status === 'done' ? '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>' : ''}
      </div>
      <div class="task-info">
        <div class="task-title">${t.title}</div>
        <div class="task-meta">
          ${badge(t.status)}
          ${badge(t.priority)}
          ${t.dueDate ? `<span class="task-due ${overdue ? 'overdue' : ''}">Due ${formatDate(t.dueDate)}</span>` : ''}
        </div>
      </div>
    </div>`;
}
