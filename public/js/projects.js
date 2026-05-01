// ===== Projects =====
async function renderProjects() {
  document.getElementById('topbar-title').textContent = 'Projects';
  document.getElementById('topbar-actions').innerHTML =
    `<button class="btn btn-primary btn-sm" id="new-project-btn" onclick="showCreateProject()">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
      New Project
    </button>`;
  const el = document.getElementById('content-area');
  el.innerHTML = `<div class="empty-state"><div class="empty-icon">⏳</div><div class="empty-title">Loading...</div></div>`;

  try {
    const { projects } = await API.get('/projects');
    if (!projects.length) {
      el.innerHTML = `<div class="empty-state">
        <div class="empty-icon">📁</div>
        <div class="empty-title">No projects yet</div>
        <div class="empty-desc">Create your first project to get started</div>
        <br><button class="btn btn-primary" onclick="showCreateProject()">Create Project</button>
      </div>`;
      return;
    }
    el.innerHTML = `<div class="projects-grid">${projects.map(p => projectCard(p)).join('')}</div>`;
  } catch (err) {
    el.innerHTML = `<div class="empty-state"><div class="empty-title">Error loading projects</div><div class="empty-desc">${err.message}</div></div>`;
  }
}

function projectCard(p) {
  const pct = taskProgress(p.tasks);
  const done = (p.tasks||[]).filter(t=>t.status==='done').length;
  const total = (p.tasks||[]).length;
  const isAdmin = currentUser.role === 'admin';
  return `
    <div class="project-card" style="--project-color:${p.color||'#6366f1'}" onclick="navigate('project-detail','${p.id}')">
      <div class="project-card-header">
        <div>
          <div class="project-name">${p.name}</div>
          <div class="project-desc">${p.description || 'No description'}</div>
        </div>
        ${badge(p.status)}
      </div>
      <div class="project-progress">
        <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
        <div class="progress-text">${done}/${total} tasks · ${pct}%</div>
      </div>
      <div class="project-footer">
        <div class="project-meta">
          <span>🗓 ${p.deadline ? formatDate(p.deadline) : 'No deadline'}</span>
          <span>👤 ${p.owner?.name || '—'}</span>
        </div>
        ${isAdmin ? `<div class="project-actions" onclick="event.stopPropagation()">
          <button class="btn-icon" title="Edit" onclick="showEditProject('${p.id}')">✏️</button>
          <button class="btn-icon" title="Delete" onclick="deleteProject('${p.id}')">🗑️</button>
        </div>` : ''}
      </div>
    </div>`;
}

function showCreateProject() {
  const colors = getProjectColors();
  const colorBtns = colors.map(c =>
    `<button type="button" class="color-btn" data-color="${c}" style="width:26px;height:26px;border-radius:50%;background:${c};border:2px solid transparent;margin:2px;cursor:pointer" onclick="selectColor('${c}')"></button>`
  ).join('');
  openModal('New Project', `
    <form id="create-project-form">
      <div class="form-group"><label>Project Name *</label><input id="p-name" required placeholder="e.g. Website Redesign"/></div>
      <div class="form-group"><label>Description</label><textarea id="p-desc" placeholder="What is this project about?"></textarea></div>
      <div class="form-row">
        <div class="form-group"><label>Status</label>
          <select id="p-status"><option value="active">Active</option><option value="on-hold">On Hold</option><option value="completed">Completed</option></select>
        </div>
        <div class="form-group"><label>Deadline</label><input id="p-deadline" type="date"/></div>
      </div>
      <div class="form-group"><label>Color</label><div style="display:flex;flex-wrap:wrap">${colorBtns}</div><input type="hidden" id="p-color" value="${colors[0]}"/></div>
      <div class="modal-footer">
        <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn btn-primary" id="create-project-btn" data-label="Create Project">Create Project</button>
      </div>
    </form>`, handleCreateProject);
  selectColor(colors[0]);
}

function selectColor(c) {
  document.getElementById('p-color').value = c;
  document.querySelectorAll('.color-btn').forEach(b => {
    b.style.borderColor = b.dataset.color === c ? 'white' : 'transparent';
  });
}

async function handleCreateProject(e) {
  e.preventDefault();
  setLoadingBtn('create-project-btn', true);
  try {
    await API.post('/projects', {
      name: document.getElementById('p-name').value,
      description: document.getElementById('p-desc').value,
      status: document.getElementById('p-status').value,
      deadline: document.getElementById('p-deadline').value || null,
      color: document.getElementById('p-color').value,
    });
    closeModal();
    toast('Project created!', 'success');
    renderProjects();
  } catch (err) {
    toast(err.message, 'error');
  } finally {
    setLoadingBtn('create-project-btn', false);
  }
}

async function showEditProject(id) {
  try {
    const { project } = await API.get(`/projects/${id}`);
    const colors = getProjectColors();
    const colorBtns = colors.map(c =>
      `<button type="button" class="color-btn" data-color="${c}" style="width:26px;height:26px;border-radius:50%;background:${c};border:2px solid transparent;margin:2px;cursor:pointer" onclick="selectColor('${c}')"></button>`
    ).join('');
    openModal('Edit Project', `
      <form id="edit-project-form">
        <div class="form-group"><label>Project Name</label><input id="ep-name" value="${project.name}" required/></div>
        <div class="form-group"><label>Description</label><textarea id="ep-desc">${project.description || ''}</textarea></div>
        <div class="form-row">
          <div class="form-group"><label>Status</label>
            <select id="ep-status">
              ${['active','on-hold','completed','cancelled'].map(s=>`<option value="${s}" ${project.status===s?'selected':''}>${s}</option>`).join('')}
            </select>
          </div>
          <div class="form-group"><label>Deadline</label><input id="ep-deadline" type="date" value="${project.deadline||''}"/></div>
        </div>
        <div class="form-group"><label>Color</label><div style="display:flex;flex-wrap:wrap">${colorBtns}</div><input type="hidden" id="ep-color" value="${project.color||colors[0]}"/></div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button>
          <button type="submit" class="btn btn-primary" id="edit-project-btn" data-label="Save Changes">Save Changes</button>
        </div>
      </form>`, (e) => handleEditProject(e, id));
    selectColor(project.color || colors[0]);
  } catch (err) { toast(err.message, 'error'); }
}

async function handleEditProject(e, id) {
  e.preventDefault();
  setLoadingBtn('edit-project-btn', true);
  try {
    await API.put(`/projects/${id}`, {
      name: document.getElementById('ep-name').value,
      description: document.getElementById('ep-desc').value,
      status: document.getElementById('ep-status').value,
      deadline: document.getElementById('ep-deadline').value || null,
      color: document.getElementById('ep-color').value,
    });
    closeModal(); toast('Project updated!', 'success'); renderProjects();
  } catch (err) { toast(err.message, 'error'); }
  finally { setLoadingBtn('edit-project-btn', false); }
}

async function deleteProject(id) {
  if (!confirm('Delete this project and all its tasks?')) return;
  try {
    await API.delete(`/projects/${id}`);
    toast('Project deleted', 'success');
    renderProjects();
  } catch (err) { toast(err.message, 'error'); }
}

// ===== Project Detail =====
let currentProject = null;
let activeProjectTab = 'kanban';

async function renderProjectDetail(id) {
  const el = document.getElementById('content-area');
  el.innerHTML = `<div class="empty-state"><div class="empty-icon">⏳</div><div class="empty-title">Loading project...</div></div>`;
  document.getElementById('topbar-actions').innerHTML = '';

  try {
    const { project } = await API.get(`/projects/${id}`);
    currentProject = project;

    const isProjectAdmin = currentUser.role === 'admin' ||
      (project.members || []).some(m => m.id === currentUser.id && m.ProjectMember?.role === 'admin');

    document.getElementById('topbar-title').textContent = project.name;
    document.getElementById('topbar-actions').innerHTML = isProjectAdmin
      ? `<button class="btn btn-primary btn-sm" onclick="showCreateTask('${id}')">+ Add Task</button>
         <button class="btn btn-secondary btn-sm" onclick="showAddMember('${id}')">+ Member</button>`
      : '';

    el.innerHTML = `
      <div class="project-detail-header">
        <div class="project-detail-color" style="background:${project.color||'#6366f1'}"></div>
        <div class="project-detail-info">
          <div class="project-detail-name">${project.name}</div>
          <div class="project-detail-desc">${project.description || 'No description'}</div>
          <div style="display:flex;gap:12px;margin-top:8px;flex-wrap:wrap">
            ${badge(project.status)}
            <span style="color:var(--text2);font-size:0.8rem">🗓 ${project.deadline ? formatDate(project.deadline) : 'No deadline'}</span>
            <span style="color:var(--text2);font-size:0.8rem">👤 ${project.owner?.name}</span>
          </div>
        </div>
      </div>
      <div class="tabs">
        <button class="tab-btn active" id="tab-kanban" onclick="switchProjectTab('kanban','${id}')">Kanban Board</button>
        <button class="tab-btn" id="tab-list" onclick="switchProjectTab('list','${id}')">Task List</button>
        <button class="tab-btn" id="tab-members" onclick="switchProjectTab('members','${id}')">Members</button>
      </div>
      <div id="project-tab-content"></div>`;

    renderKanban(project, isProjectAdmin);
  } catch (err) {
    el.innerHTML = `<div class="empty-state"><div class="empty-title">Error</div><div class="empty-desc">${err.message}</div></div>`;
  }
}

function switchProjectTab(tab, id) {
  activeProjectTab = tab;
  ['kanban','list','members'].forEach(t => {
    document.getElementById(`tab-${t}`)?.classList.toggle('active', t === tab);
  });
  if (tab === 'kanban') renderKanban(currentProject, isProjectAdminCheck());
  else if (tab === 'list') renderTaskList(currentProject, isProjectAdminCheck());
  else renderMembers(currentProject, isProjectAdminCheck());
}

function isProjectAdminCheck() {
  if (!currentProject) return false;
  return currentUser.role === 'admin' ||
    (currentProject.members || []).some(m => m.id === currentUser.id && m.ProjectMember?.role === 'admin');
}

function renderKanban(project, isAdmin) {
  const tasks = project.tasks || [];
  const cols = [
    { key: 'todo', label: 'To Do', color: '#6366f1' },
    { key: 'in-progress', label: 'In Progress', color: '#eab308' },
    { key: 'done', label: 'Done', color: '#22c55e' },
  ];
  document.getElementById('project-tab-content').innerHTML = `
    <div class="kanban-board">
      ${cols.map(col => {
        const colTasks = tasks.filter(t => t.status === col.key);
        return `
          <div class="kanban-col">
            <div class="kanban-col-header">
              <div class="kanban-col-title">
                <span style="width:8px;height:8px;border-radius:50%;background:${col.color};display:inline-block"></span>
                ${col.label}
              </div>
              <span class="kanban-count">${colTasks.length}</span>
            </div>
            <div class="kanban-cards">
              ${colTasks.length === 0
                ? `<div style="text-align:center;color:var(--text3);font-size:0.8rem;padding:20px">No tasks</div>`
                : colTasks.map(t => kanbanCard(t, isAdmin)).join('')}
            </div>
          </div>`;
      }).join('')}
    </div>`;
}

function kanbanCard(t, isAdmin) {
  const overdue = isOverdue(t.dueDate, t.status);
  return `
    <div class="kanban-card">
      <div class="kanban-card-title">${t.title}</div>
      <div style="margin-bottom:8px">${badge(t.priority)}</div>
      ${t.dueDate ? `<div style="font-size:0.72rem;color:${overdue?'var(--red)':'var(--text2)'}">🗓 ${formatDate(t.dueDate)}${overdue?' · Overdue':''}</div>` : ''}
      <div class="kanban-card-footer" style="margin-top:8px">
        <div class="assignee-chip">
          ${t.assignee ? `<div class="assignee-dot">${avatarInitials(t.assignee.name)}</div><span>${t.assignee.name}</span>` : `<span style="color:var(--text3)">Unassigned</span>`}
        </div>
        ${isAdmin ? `<div style="display:flex;gap:4px">
          <button class="btn-icon" style="width:24px;height:24px;font-size:0.75rem" onclick="showEditTask('${t.id}','${currentProject.id}')" title="Edit">✏️</button>
          <button class="btn-icon" style="width:24px;height:24px;font-size:0.75rem" onclick="deleteTask('${t.id}','${currentProject.id}')" title="Delete">🗑️</button>
        </div>` : `<button class="btn btn-secondary btn-sm" onclick="patchTaskStatus('${t.id}','${currentProject.id}')">Update</button>`}
      </div>
    </div>`;
}

function renderTaskList(project, isAdmin) {
  const tasks = project.tasks || [];
  if (!tasks.length) {
    document.getElementById('project-tab-content').innerHTML =
      `<div class="empty-state"><div class="empty-icon">📋</div><div class="empty-title">No tasks yet</div></div>`;
    return;
  }
  document.getElementById('project-tab-content').innerHTML = `
    <div class="table-wrap">
      <table class="data-table">
        <thead><tr>
          <th>Title</th><th>Status</th><th>Priority</th><th>Assignee</th><th>Due Date</th>
          ${isAdmin ? '<th>Actions</th>' : ''}
        </tr></thead>
        <tbody>
          ${tasks.map(t => `
            <tr>
              <td><div style="font-weight:500">${t.title}</div>${t.description?`<div style="color:var(--text2);font-size:0.78rem">${t.description.slice(0,60)}${t.description.length>60?'...':''}</div>`:''}</td>
              <td>${badge(t.status)}</td>
              <td>${badge(t.priority)}</td>
              <td>${t.assignee ? `<div style="display:flex;align-items:center;gap:6px"><div class="assignee-dot">${avatarInitials(t.assignee.name)}</div>${t.assignee.name}</div>` : '<span style="color:var(--text3)">—</span>'}</td>
              <td><span style="color:${isOverdue(t.dueDate,t.status)?'var(--red)':'inherit'}">${formatDate(t.dueDate)}</span></td>
              ${isAdmin ? `<td style="display:flex;gap:6px">
                <button class="btn btn-secondary btn-sm" onclick="showEditTask('${t.id}','${project.id}')">Edit</button>
                <button class="btn btn-danger btn-sm" onclick="deleteTask('${t.id}','${project.id}')">Delete</button>
              </td>` : ''}
            </tr>`).join('')}
        </tbody>
      </table>
    </div>`;
}

function renderMembers(project, isAdmin) {
  const members = project.members || [];
  document.getElementById('project-tab-content').innerHTML = `
    <div class="table-wrap" style="max-width:600px">
      ${members.map(m => `
        <div class="member-row">
          <div class="member-avatar">${avatarInitials(m.name)}</div>
          <div class="member-info">
            <div class="member-name">${m.name}</div>
            <div class="member-email">${m.email}</div>
          </div>
          ${badge(m.ProjectMember?.role || 'member')}
          ${isAdmin && m.id !== project.ownerId ? `
            <button class="btn btn-danger btn-sm" onclick="removeMember('${project.id}','${m.id}')">Remove</button>` : ''}
        </div>`).join('') || `<div style="padding:24px;text-align:center;color:var(--text2)">No members</div>`}
    </div>`;
}

async function showAddMember(projectId) {
  try {
    const { users } = await API.get('/users');
    const opts = users.map(u => `<option value="${u.id}">${u.name} (${u.email})</option>`).join('');
    openModal('Add Member', `
      <form id="add-member-form">
        <div class="form-group"><label>Select User</label><select id="am-user">${opts}</select></div>
        <div class="form-group"><label>Project Role</label>
          <select id="am-role"><option value="member">Member</option><option value="admin">Admin</option></select>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button>
          <button type="submit" class="btn btn-primary" id="am-btn" data-label="Add Member">Add Member</button>
        </div>
      </form>`, (e) => handleAddMember(e, projectId));
  } catch (err) { toast(err.message, 'error'); }
}

async function handleAddMember(e, projectId) {
  e.preventDefault();
  setLoadingBtn('am-btn', true);
  try {
    await API.post(`/projects/${projectId}/members`, {
      userId: document.getElementById('am-user').value,
      role: document.getElementById('am-role').value,
    });
    closeModal(); toast('Member added!', 'success'); renderProjectDetail(projectId);
  } catch (err) { toast(err.message, 'error'); }
  finally { setLoadingBtn('am-btn', false); }
}

async function removeMember(projectId, userId) {
  if (!confirm('Remove this member from the project?')) return;
  try {
    await API.delete(`/projects/${projectId}/members/${userId}`);
    toast('Member removed', 'success'); renderProjectDetail(projectId);
  } catch (err) { toast(err.message, 'error'); }
}
