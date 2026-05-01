// ===== Tasks (My Tasks page + task CRUD) =====
async function renderMyTasks() {
  document.getElementById('topbar-title').textContent = 'My Tasks';
  document.getElementById('topbar-actions').innerHTML = '';
  const el = document.getElementById('content-area');
  el.innerHTML = `<div class="empty-state"><div class="empty-icon">⏳</div><div class="empty-title">Loading tasks...</div></div>`;

  try {
    const { tasks } = await API.get('/tasks/my');
    if (!tasks.length) {
      el.innerHTML = `<div class="empty-state"><div class="empty-icon">✅</div><div class="empty-title">All clear!</div><div class="empty-desc">No tasks assigned to you</div></div>`;
      return;
    }

    const groups = {
      overdue: tasks.filter(t => isOverdue(t.dueDate, t.status)),
      todo: tasks.filter(t => t.status === 'todo' && !isOverdue(t.dueDate, t.status)),
      'in-progress': tasks.filter(t => t.status === 'in-progress' && !isOverdue(t.dueDate, t.status)),
      done: tasks.filter(t => t.status === 'done'),
    };

    el.innerHTML = Object.entries(groups).map(([key, ts]) => {
      if (!ts.length) return '';
      const labels = { overdue: '⚠️ Overdue', todo: '📋 To Do', 'in-progress': '🔄 In Progress', done: '✅ Done' };
      return `
        <div style="margin-bottom:28px">
          <div class="section-header"><span class="section-title">${labels[key]} (${ts.length})</span></div>
          <div class="task-list">${ts.map(t => fullTaskRow(t)).join('')}</div>
        </div>`;
    }).join('');
  } catch (err) {
    el.innerHTML = `<div class="empty-state"><div class="empty-title">Error</div><div class="empty-desc">${err.message}</div></div>`;
  }
}

function fullTaskRow(t) {
  const overdue = isOverdue(t.dueDate, t.status);
  return `
    <div class="task-item ${overdue ? 'overdue' : ''}">
      <div class="task-check ${t.status === 'done' ? 'done' : ''}">
        ${t.status === 'done' ? `<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>` : ''}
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

async function showCreateTask(projectId) {
  try {
    const { project } = await API.get(`/projects/${projectId}`);
    const memberOpts = (project.members || []).map(m =>
      `<option value="${m.id}">${m.name}</option>`).join('');
    openModal('New Task', `
      <form id="create-task-form">
        <div class="form-group"><label>Title *</label><input id="t-title" required placeholder="Task title"/></div>
        <div class="form-group"><label>Description</label><textarea id="t-desc" placeholder="Optional details"></textarea></div>
        <div class="form-row">
          <div class="form-group"><label>Status</label>
            <select id="t-status">
              <option value="todo">To Do</option>
              <option value="in-progress">In Progress</option>
              <option value="done">Done</option>
            </select>
          </div>
          <div class="form-group"><label>Priority</label>
            <select id="t-priority">
              <option value="low">Low</option>
              <option value="medium" selected>Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group"><label>Assignee</label>
            <select id="t-assignee"><option value="">Unassigned</option>${memberOpts}</select>
          </div>
          <div class="form-group"><label>Due Date</label><input id="t-due" type="date"/></div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button>
          <button type="submit" class="btn btn-primary" id="create-task-btn" data-label="Create Task">Create Task</button>
        </div>
      </form>`, (e) => handleCreateTask(e, projectId));
  } catch (err) { toast(err.message, 'error'); }
}

async function handleCreateTask(e, projectId) {
  e.preventDefault();
  setLoadingBtn('create-task-btn', true);
  try {
    await API.post(`/tasks/project/${projectId}`, {
      title: document.getElementById('t-title').value,
      description: document.getElementById('t-desc').value,
      status: document.getElementById('t-status').value,
      priority: document.getElementById('t-priority').value,
      assigneeId: document.getElementById('t-assignee').value || null,
      dueDate: document.getElementById('t-due').value || null,
    });
    closeModal(); toast('Task created!', 'success'); renderProjectDetail(projectId);
  } catch (err) { toast(err.message, 'error'); }
  finally { setLoadingBtn('create-task-btn', false); }
}

async function showEditTask(taskId, projectId) {
  try {
    const { project } = await API.get(`/projects/${projectId}`);
    const task = (project.tasks || []).find(t => t.id === taskId);
    if (!task) { toast('Task not found', 'error'); return; }
    const memberOpts = (project.members || []).map(m =>
      `<option value="${m.id}" ${task.assigneeId===m.id?'selected':''}>${m.name}</option>`).join('');
    openModal('Edit Task', `
      <form id="edit-task-form">
        <div class="form-group"><label>Title</label><input id="et-title" value="${task.title}" required/></div>
        <div class="form-group"><label>Description</label><textarea id="et-desc">${task.description||''}</textarea></div>
        <div class="form-row">
          <div class="form-group"><label>Status</label>
            <select id="et-status">
              ${['todo','in-progress','done'].map(s=>`<option value="${s}" ${task.status===s?'selected':''}>${s}</option>`).join('')}
            </select>
          </div>
          <div class="form-group"><label>Priority</label>
            <select id="et-priority">
              ${['low','medium','high','critical'].map(p=>`<option value="${p}" ${task.priority===p?'selected':''}>${p}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group"><label>Assignee</label>
            <select id="et-assignee"><option value="">Unassigned</option>${memberOpts}</select>
          </div>
          <div class="form-group"><label>Due Date</label><input id="et-due" type="date" value="${task.dueDate||''}"/></div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button>
          <button type="submit" class="btn btn-primary" id="edit-task-btn" data-label="Save">Save Changes</button>
        </div>
      </form>`, (e) => handleEditTask(e, taskId, projectId));
  } catch (err) { toast(err.message, 'error'); }
}

async function handleEditTask(e, taskId, projectId) {
  e.preventDefault();
  setLoadingBtn('edit-task-btn', true);
  try {
    await API.put(`/tasks/project/${projectId}/${taskId}`, {
      title: document.getElementById('et-title').value,
      description: document.getElementById('et-desc').value,
      status: document.getElementById('et-status').value,
      priority: document.getElementById('et-priority').value,
      assigneeId: document.getElementById('et-assignee').value || null,
      dueDate: document.getElementById('et-due').value || null,
    });
    closeModal(); toast('Task updated!', 'success'); renderProjectDetail(projectId);
  } catch (err) { toast(err.message, 'error'); }
  finally { setLoadingBtn('edit-task-btn', false); }
}

async function deleteTask(taskId, projectId) {
  if (!confirm('Delete this task?')) return;
  try {
    await API.delete(`/tasks/project/${projectId}/${taskId}`);
    toast('Task deleted', 'success'); renderProjectDetail(projectId);
  } catch (err) { toast(err.message, 'error'); }
}

async function patchTaskStatus(taskId, projectId) {
  const statuses = ['todo', 'in-progress', 'done'];
  openModal('Update Status', `
    <div style="display:flex;flex-direction:column;gap:10px">
      ${statuses.map(s => `
        <button class="btn btn-secondary" style="justify-content:flex-start" onclick="applyStatus('${taskId}','${projectId}','${s}')">
          ${badge(s)} ${s.replace('-', ' ')}
        </button>`).join('')}
    </div>`);
}

async function applyStatus(taskId, projectId, status) {
  try {
    await API.patch(`/tasks/project/${projectId}/${taskId}/status`, { status });
    closeModal(); toast('Status updated!', 'success'); renderProjectDetail(projectId);
  } catch (err) { toast(err.message, 'error'); }
}
