// ===== App Router / Bootstrap =====
function navigate(page, id) {
  // Highlight active nav
  ['dashboard','projects','tasks','users'].forEach(p => {
    document.getElementById(`nav-${p}`)?.classList.remove('active');
  });

  if (page === 'dashboard') {
    document.getElementById('nav-dashboard')?.classList.add('active');
    renderDashboard();
  } else if (page === 'projects') {
    document.getElementById('nav-projects')?.classList.add('active');
    renderProjects();
  } else if (page === 'project-detail') {
    document.getElementById('nav-projects')?.classList.add('active');
    renderProjectDetail(id);
  } else if (page === 'tasks') {
    document.getElementById('nav-tasks')?.classList.add('active');
    renderMyTasks();
  } else if (page === 'users') {
    document.getElementById('nav-users')?.classList.add('active');
    renderUsers();
  }

  // Close sidebar on mobile
  if (window.innerWidth < 900) {
    document.getElementById('sidebar').classList.remove('open');
  }
  return false;
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}

function initApp() {
  document.getElementById('auth-page').classList.add('hidden');
  document.getElementById('app-shell').classList.remove('hidden');

  // Update sidebar user info
  document.getElementById('sidebar-name').textContent = currentUser.name;
  document.getElementById('sidebar-role').textContent = currentUser.role;
  document.getElementById('sidebar-avatar').textContent = avatarInitials(currentUser.name);

  // Show admin-only nav items
  if (currentUser.role === 'admin') {
    document.querySelectorAll('.admin-only').forEach(el => el.classList.remove('hidden'));
  }

  navigate('dashboard');
}

// ===== Seed demo data after first admin login =====
async function seedDemoIfNeeded() {
  try {
    const { projects } = await API.get('/projects');
    if (projects.length > 0) return; // already seeded
    if (currentUser.role !== 'admin') return;

    // Create sample projects
    const p1 = await API.post('/projects', {
      name: 'Website Redesign',
      description: 'Full overhaul of the company website with modern design and improved performance.',
      status: 'active',
      deadline: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
      color: '#6366f1',
    });
    const p2 = await API.post('/projects', {
      name: 'Mobile App MVP',
      description: 'Build the minimum viable product for the iOS and Android mobile app.',
      status: 'active',
      deadline: new Date(Date.now() + 60 * 86400000).toISOString().split('T')[0],
      color: '#8b5cf6',
    });

    // Create sample tasks for project 1
    const taskData = [
      { title: 'Design system setup', status: 'done', priority: 'high', dueDate: new Date(Date.now() - 5*86400000).toISOString().split('T')[0] },
      { title: 'Homepage hero section', status: 'in-progress', priority: 'high', dueDate: new Date(Date.now() + 3*86400000).toISOString().split('T')[0] },
      { title: 'Navigation component', status: 'todo', priority: 'medium', dueDate: new Date(Date.now() + 7*86400000).toISOString().split('T')[0] },
      { title: 'Contact page form', status: 'todo', priority: 'low', dueDate: new Date(Date.now() + 14*86400000).toISOString().split('T')[0] },
    ];
    for (const t of taskData) {
      await API.post(`/tasks/project/${p1.project.id}`, { ...t, assigneeId: currentUser.id });
    }

    const taskData2 = [
      { title: 'User authentication flow', status: 'in-progress', priority: 'critical', dueDate: new Date(Date.now() + 5*86400000).toISOString().split('T')[0] },
      { title: 'Push notifications', status: 'todo', priority: 'medium', dueDate: new Date(Date.now() + 20*86400000).toISOString().split('T')[0] },
    ];
    for (const t of taskData2) {
      await API.post(`/tasks/project/${p2.project.id}`, { ...t, assigneeId: currentUser.id });
    }
  } catch (_) { /* silent fail — demo seed not critical */ }
}

// ===== Bootstrap on page load =====
window.addEventListener('DOMContentLoaded', async () => {
  const token = localStorage.getItem('token');
  const userStr = localStorage.getItem('user');
  if (token && userStr) {
    try {
      currentUser = JSON.parse(userStr);
      // Verify token still valid
      const data = await API.get('/auth/me');
      currentUser = data.user;
      localStorage.setItem('user', JSON.stringify(currentUser));
      initApp();
      await seedDemoIfNeeded();
    } catch {
      // Token expired
      logout();
    }
  }
});
