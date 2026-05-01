// ===== Users page (Admin only) =====
async function renderUsers() {
  document.getElementById('topbar-title').textContent = 'Team Members';
  document.getElementById('topbar-actions').innerHTML = '';
  const el = document.getElementById('content-area');
  el.innerHTML = `<div class="empty-state"><div class="empty-icon">⏳</div><div class="empty-title">Loading...</div></div>`;

  try {
    const { users } = await API.get('/users');
    if (!users.length) {
      el.innerHTML = `<div class="empty-state"><div class="empty-icon">👥</div><div class="empty-title">No users</div></div>`;
      return;
    }
    el.innerHTML = `<div class="users-grid">${users.map(u => `
      <div class="user-tile">
        <div class="user-tile-avatar">${avatarInitials(u.name)}</div>
        <div class="user-tile-name">${u.name}</div>
        <div class="user-tile-email">${u.email}</div>
        ${badge(u.role)}
        <div style="margin-top:8px;color:var(--text3);font-size:0.75rem">Joined ${formatDate(u.createdAt)}</div>
      </div>`).join('')}</div>`;
  } catch (err) {
    el.innerHTML = `<div class="empty-state"><div class="empty-title">Error</div><div class="empty-desc">${err.message}</div></div>`;
  }
}
