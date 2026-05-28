
let tasks = JSON.parse(localStorage.getItem('taskr-v2')) || [];
let currentFilter = 'all';
let currentCategory = 'all';
let searchQuery = '';

const CATEGORIES = {
  work:     { label: 'muncă',        color: '#60a5fa' },
  personal: { label: 'personal',     color: '#34d399' },
  shopping: { label: 'cumpărături',  color: '#fbbf24' },
  health:   { label: 'sănătate',     color: '#f87171' },
};

const PRIORITIES = {
  low:    { label: 'mică',    class: 'priority-low' },
  medium: { label: 'normală', class: 'priority-medium' },
  high:   { label: 'urgentă', class: 'priority-high' },
};

function saveTasks() {
  localStorage.setItem('taskr-v2', JSON.stringify(tasks));
}

function displayDate() {
  const options = { weekday: 'long', day: 'numeric', month: 'long' };
  document.getElementById('currentDate').textContent =
    new Date().toLocaleDateString('ro-RO', options);
}


function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}


function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}


function formatDeadline(dateStr) {
  if (!dateStr) return null;

  const deadline = new Date(dateStr + 'T00:00:00');
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const diffDays = Math.round((deadline - today) / (1000 * 60 * 60 * 24));

  if (diffDays < 0)  return { text: 'expirat',       cls: 'overdue' };
  if (diffDays === 0) return { text: 'azi',           cls: 'soon' };
  if (diffDays === 1) return { text: 'mâine',         cls: 'soon' };
  if (diffDays <= 7) return { text: `${diffDays} zile`, cls: 'soon' };

  return {
    text: deadline.toLocaleDateString('ro-RO', { day: 'numeric', month: 'short' }),
    cls: ''
  };
}


function openModal() {
  document.getElementById('modalOverlay').classList.remove('hidden');
  document.getElementById('taskTitleInput').focus();

  document.getElementById('taskDeadlineInput').min =
    new Date().toISOString().split('T')[0];
}

function closeModal() {
  document.getElementById('modalOverlay').classList.add('hidden');
  document.getElementById('taskTitleInput').value = '';
  document.getElementById('taskDescInput').value = '';
  document.getElementById('taskCatInput').value = 'work';
  document.getElementById('taskPriorityInput').value = 'medium';
  document.getElementById('taskDeadlineInput').value = '';
}

function saveTask() {
  const title = document.getElementById('taskTitleInput').value.trim();
  if (!title) {
    document.getElementById('taskTitleInput').focus();
    return;
  }

  const newTask = {
    id:       generateId(),
    title:    title,
    desc:     document.getElementById('taskDescInput').value.trim(),
    category: document.getElementById('taskCatInput').value,
    priority: document.getElementById('taskPriorityInput').value,
    deadline: document.getElementById('taskDeadlineInput').value,
    done:     false,
    createdAt: Date.now(),
  };

  tasks.unshift(newTask);
  saveTasks();
  closeModal();
  render();
}


function toggleTask(id) {
  tasks = tasks.map(t => t.id === id ? { ...t, done: !t.done } : t);
  saveTasks();
  render();
}


function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  saveTasks();
  render();
}


function clearDone() {
  tasks = tasks.filter(t => !t.done);
  saveTasks();
  render();
}


function getFilteredTasks() {
  return tasks.filter(t => {
    if (currentFilter === 'active' && t.done)  return false;
    if (currentFilter === 'done'   && !t.done) return false;

    if (currentCategory !== 'all' && t.category !== currentCategory) return false;

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      if (!t.title.toLowerCase().includes(q) &&
          !t.desc?.toLowerCase().includes(q)) return false;
    }

    return true;
  });
}


function updateStats() {
  const total  = tasks.length;
  const done   = tasks.filter(t => t.done).length;
  const active = total - done;
  const pct    = total > 0 ? Math.round((done / total) * 100) : 0;

  document.getElementById('statTotal').textContent  = total;
  document.getElementById('statActive').textContent = active;
  document.getElementById('statDone').textContent   = done;
  document.getElementById('progressPercent').textContent = pct + '%';
  document.getElementById('progressFill').style.width    = pct + '%';

  document.getElementById('catAll').textContent      = total;
  document.getElementById('catWork').textContent     = tasks.filter(t => t.category === 'work').length;
  document.getElementById('catPersonal').textContent = tasks.filter(t => t.category === 'personal').length;
  document.getElementById('catShopping').textContent = tasks.filter(t => t.category === 'shopping').length;
  document.getElementById('catHealth').textContent   = tasks.filter(t => t.category === 'health').length;
}


function render() {
  updateStats();

  const filtered = getFilteredTasks();
  const listEl   = document.getElementById('taskList');
  const emptyEl  = document.getElementById('emptyState');
  const emptyText = document.getElementById('emptyText');

  if (filtered.length === 0) {
    listEl.innerHTML = '';
    emptyEl.classList.remove('hidden');
    if (searchQuery)                    emptyText.textContent = 'niciun rezultat pentru "' + searchQuery + '"';
    else if (currentFilter === 'done')  emptyText.textContent = 'niciun task finalizat';
    else if (currentFilter === 'active') emptyText.textContent = 'toate taskurile sunt gata! 🎉';
    else                                emptyText.textContent = 'niciun task adăugat încă';
    return;
  }

  emptyEl.classList.add('hidden');

  listEl.innerHTML = filtered.map(task => {
    const priority = PRIORITIES[task.priority];
    const deadline = formatDeadline(task.deadline);

    return `
      <div class="task-item ${task.done ? 'done' : ''}" data-id="${task.id}" data-cat="${task.category}">
        <div class="task-checkbox ${task.done ? 'checked' : ''}" data-action="toggle"></div>
        <div class="task-content">
          <div class="task-title">${escapeHtml(task.title)}</div>
          ${task.desc ? `<div class="task-desc">${escapeHtml(task.desc)}</div>` : ''}
          <div class="task-meta">
            <span class="priority-badge ${priority.class}">${priority.label}</span>
            ${deadline ? `<span class="deadline-badge ${deadline.cls}">⏰ ${deadline.text}</span>` : ''}
          </div>
        </div>
        <button class="delete-btn" data-action="delete" title="Șterge">✕</button>
      </div>
    `;
  }).join('');


  listEl.querySelectorAll('.task-item').forEach(item => {
    const id = item.dataset.id;
    item.querySelector('[data-action="toggle"]').addEventListener('click', () => toggleTask(id));
    item.querySelector('[data-action="delete"]').addEventListener('click', () => deleteTask(id));
  });
}


document.getElementById('openModalBtn').addEventListener('click', openModal);
document.getElementById('closeModalBtn').addEventListener('click', closeModal);
document.getElementById('cancelModalBtn').addEventListener('click', closeModal);
document.getElementById('saveTaskBtn').addEventListener('click', saveTask);


document.getElementById('taskTitleInput').addEventListener('keydown', e => {
  if (e.key === 'Enter') saveTask();
});


document.getElementById('modalOverlay').addEventListener('click', e => {
  if (e.target === document.getElementById('modalOverlay')) closeModal();
});


document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    currentFilter = btn.dataset.filter;
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    render();
  });
});

document.querySelectorAll('.category-item').forEach(item => {
  item.addEventListener('click', () => {
    currentCategory = item.dataset.cat;
    document.querySelectorAll('.category-item').forEach(i => i.classList.remove('active'));
    item.classList.add('active');
    render();
  });
});

let searchTimer;
document.getElementById('searchInput').addEventListener('input', e => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    searchQuery = e.target.value.trim();
    render();
  }, 250);
});

document.getElementById('clearDoneBtn').addEventListener('click', clearDone);


displayDate();
render();