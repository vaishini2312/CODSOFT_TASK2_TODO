(() => {
  'use strict';

  const TASKS_KEY = 'taskflow.tasks.v1';
  const THEME_KEY = 'taskflow.theme.v1';
  const CATEGORIES = ['Personal', 'Work', 'Study', 'Projects', 'Other'];
  const PRIORITIES = ['low', 'medium', 'high'];
  const state = {
    tasks: [],
    view: 'all',
    status: 'all',
    priority: 'all',
    category: 'all',
    search: ''
  };

  const elements = {
    list: document.querySelector('#task-list'),
    empty: document.querySelector('#empty-state'),
    emptyTitle: document.querySelector('#empty-title'),
    emptyDescription: document.querySelector('#empty-description'),
    totalStat: document.querySelector('#total-stat'),
    completedStat: document.querySelector('#completed-stat'),
    pendingStat: document.querySelector('#pending-stat'),
    percentStat: document.querySelector('#percent-stat'),
    progressBar: document.querySelector('#progress-bar'),
    progressCaption: document.querySelector('#progress-caption'),
    visibleCount: document.querySelector('#visible-count'),
    allCount: document.querySelector('#all-count'),
    categoryNav: document.querySelector('#category-nav'),
    title: document.querySelector('#task-title'),
    description: document.querySelector('#task-description'),
    category: document.querySelector('#task-category'),
    priority: document.querySelector('#task-priority'),
    dueDate: document.querySelector('#task-due-date'),
    taskId: document.querySelector('#task-id'),
    modal: document.querySelector('#task-modal'),
    form: document.querySelector('#task-form'),
    formError: document.querySelector('#form-error'),
    modalTitle: document.querySelector('#modal-title'),
    saveTaskButton: document.querySelector('#save-task-button'),
    search: document.querySelector('#task-search'),
    priorityFilter: document.querySelector('#priority-filter'),
    categoryFilter: document.querySelector('#category-filter'),
    toastRegion: document.querySelector('#toast-region')
  };

  function safeRead(key, fallback) {
    try {
      const value = localStorage.getItem(key);
      return value === null ? fallback : JSON.parse(value);
    } catch (error) {
      console.error(`TaskFlow could not read "${key}" from local storage.`, error);
      showNotification('Saved data could not be read. Your browser storage may be unavailable.', 'error');
      return fallback;
    }
  }

  function saveTasks() {
    try {
      localStorage.setItem(TASKS_KEY, JSON.stringify(state.tasks));
      return true;
    } catch (error) {
      console.error('TaskFlow could not save tasks to local storage.', error);
      showNotification('Could not save your changes. Check browser storage availability.', 'error');
      return false;
    }
  }

  function validTask(task) {
    return task && typeof task.id === 'string' && typeof task.title === 'string' &&
      task.title.trim() && typeof task.description === 'string' &&
      CATEGORIES.includes(task.category) && PRIORITIES.includes(task.priority) &&
      typeof task.completed === 'boolean' &&
      (task.dueDate === '' || (typeof task.dueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(task.dueDate)));
  }

  function loadTasks() {
    const saved = safeRead(TASKS_KEY, []);
    if (!Array.isArray(saved)) {
      console.error('TaskFlow ignored saved task data because it was not a list.');
      showNotification('Saved task data was invalid and could not be loaded.', 'error');
      return;
    }
    const seenIds = new Set();
    state.tasks = saved.filter((task) => {
      if (!validTask(task) || seenIds.has(task.id)) return false;
      seenIds.add(task.id);
      return true;
    }).map((task) => ({
      id: task.id,
      title: task.title.trim(),
      description: task.description,
      category: task.category,
      priority: task.priority,
      dueDate: task.dueDate,
      completed: task.completed,
      createdAt: typeof task.createdAt === 'string' ? task.createdAt : new Date().toISOString()
    }));
    if (state.tasks.length !== saved.length) saveTasks();
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[character]));
  }

  function localDateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function formatDueDate(value) {
    if (!value) return '';
    const [year, month, day] = value.split('-').map(Number);
    return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(new Date(year, month - 1, day));
  }

  function showNotification(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast${type === 'error' ? ' error' : ''}`;
    toast.innerHTML = `<i data-lucide="${type === 'error' ? 'circle-alert' : 'circle-check'}"></i><span>${escapeHtml(message)}</span>`;
    elements.toastRegion.append(toast);
    createIcons();
    window.setTimeout(() => toast.remove(), 3400);
  }

  function createIcons() {
    if (window.lucide) window.lucide.createIcons();
  }

  function updateStatistics() {
    const total = state.tasks.length;
    const completed = state.tasks.filter((task) => task.completed).length;
    const pending = total - completed;
    const percent = total ? Math.round((completed / total) * 100) : 0;
    elements.totalStat.textContent = total;
    elements.completedStat.textContent = completed;
    elements.pendingStat.textContent = pending;
    elements.percentStat.textContent = `${percent}%`;
    elements.progressBar.style.width = `${percent}%`;
    elements.progressCaption.textContent = percent === 100 && total ? 'All caught up!' : percent >= 50 ? 'Great momentum' : 'Keep it going';
    elements.allCount.textContent = total;
  }

  function updateCategoryNavigation() {
    elements.categoryNav.innerHTML = CATEGORIES.map((category) => {
      const count = state.tasks.filter((task) => task.category === category).length;
      return `<button class="category-link${state.category === category ? ' active' : ''}" data-category="${category}" aria-pressed="${state.category === category}">
        <span class="category-dot" aria-hidden="true"></span><span>${category}</span><span class="category-count">${count}</span>
      </button>`;
    }).join('');
  }

  function matchesView(task) {
    const today = localDateString(new Date());
    if (state.view === 'today') return task.dueDate === today;
    if (state.view === 'upcoming') return !task.completed && task.dueDate > today;
    if (state.view === 'completed') return task.completed;
    return true;
  }

  function getVisibleTasks() {
    const query = state.search.trim().toLocaleLowerCase();
    return state.tasks.filter((task) => {
      const matchesStatus = state.status === 'all' ||
        (state.status === 'completed' ? task.completed : !task.completed);
      const matchesPriority = state.priority === 'all' || task.priority === state.priority;
      const matchesCategory = state.category === 'all' || task.category === state.category;
      const matchesSearch = !query || `${task.title} ${task.description}`.toLocaleLowerCase().includes(query);
      return matchesView(task) && matchesStatus && matchesPriority && matchesCategory && matchesSearch;
    }).sort((a, b) => {
      if (a.completed !== b.completed) return Number(a.completed) - Number(b.completed);
      if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) return a.dueDate.localeCompare(b.dueDate);
      if (a.dueDate !== b.dueDate) return a.dueDate ? -1 : 1;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }

  function renderTask(task) {
    const today = localDateString(new Date());
    const overdue = !task.completed && task.dueDate && task.dueDate < today;
    const priorityLabel = task.priority.charAt(0).toUpperCase() + task.priority.slice(1);
    const dueLabel = task.dueDate ? formatDueDate(task.dueDate) : '';
    return `<article class="task-card${task.completed ? ' is-completed' : ''}${overdue ? ' is-overdue' : ''}" data-task-id="${escapeHtml(task.id)}">
      <input class="task-check" type="checkbox" aria-label="${task.completed ? 'Mark pending' : 'Mark completed'}: ${escapeHtml(task.title)}" ${task.completed ? 'checked' : ''}>
      <div class="task-main">
        <h3 class="task-title">${escapeHtml(task.title)}</h3>
        ${task.description ? `<p class="task-description">${escapeHtml(task.description)}</p>` : ''}
        <div class="task-meta">
          <span class="task-tag"><i data-lucide="folder"></i>${escapeHtml(task.category)}</span>
          <span class="task-tag priority-tag priority-${task.priority}">${priorityLabel}</span>
          ${dueLabel ? `<span class="task-tag due-tag${overdue ? ' overdue' : task.dueDate >= today ? ' upcoming' : ''}"><i data-lucide="calendar-days"></i>${overdue ? 'Overdue · ' : ''}${escapeHtml(dueLabel)}</span>` : ''}
        </div>
      </div>
      <div class="task-actions">
        <button class="task-action edit" aria-label="Edit ${escapeHtml(task.title)}" title="Edit task"><i data-lucide="pencil"></i></button>
        <button class="task-action delete" aria-label="Delete ${escapeHtml(task.title)}" title="Delete task"><i data-lucide="trash-2"></i></button>
      </div>
    </article>`;
  }

  function updateHeading() {
    const names = { dashboard: 'Dashboard', all: 'All Tasks', today: 'My Day', upcoming: 'Upcoming', completed: 'Completed' };
    document.querySelector('#task-list-title').textContent = names[state.view] || `${state.category} Tasks`;
    document.querySelectorAll('.nav-link').forEach((button) => {
      const active = button.dataset.view === state.view;
      button.classList.toggle('active', active);
      button.setAttribute('aria-current', active ? 'page' : 'false');
    });
    document.querySelectorAll('.filter-tab').forEach((button) => {
      const active = button.dataset.status === state.status;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
  }

  function renderTasks() {
    const tasks = getVisibleTasks();
    elements.list.innerHTML = tasks.map(renderTask).join('');
    elements.list.hidden = tasks.length === 0;
    elements.empty.hidden = tasks.length !== 0;
    elements.visibleCount.textContent = tasks.length;
    if (!tasks.length) {
      const filtered = state.search || state.status !== 'all' || state.priority !== 'all' ||
        state.category !== 'all' || ['today', 'upcoming', 'completed'].includes(state.view);
      elements.emptyTitle.textContent = filtered ? 'No tasks found' : 'Your day is a blank canvas';
      elements.emptyDescription.textContent = filtered
        ? 'Try adjusting your filters or add a new task.'
        : 'Add a task to get started and make today count.';
      document.querySelector('#empty-add').hidden = filtered;
    }
    updateStatistics();
    updateCategoryNavigation();
    updateHeading();
    createIcons();
  }

  function openTaskModal(task = null) {
    elements.form.reset();
    elements.formError.hidden = true;
    elements.formError.textContent = '';
    elements.taskId.value = task ? task.id : '';
    elements.title.value = task ? task.title : '';
    elements.description.value = task ? task.description : '';
    elements.category.value = task ? task.category : 'Personal';
    elements.priority.value = task ? task.priority : 'medium';
    elements.dueDate.value = task ? task.dueDate : '';
    elements.modalTitle.textContent = task ? 'Edit task' : 'Create a task';
    elements.saveTaskButton.innerHTML = `<i data-lucide="${task ? 'save' : 'plus'}"></i><span>${task ? 'Save changes' : 'Create task'}</span>`;
    elements.modal.hidden = false;
    document.body.style.overflow = 'hidden';
    createIcons();
    window.setTimeout(() => elements.title.focus(), 0);
  }

  function closeTaskModal() {
    elements.modal.hidden = true;
    document.body.style.overflow = '';
  }

  function submitTask(event) {
    event.preventDefault();
    const title = elements.title.value.trim();
    if (!title) {
      elements.formError.textContent = 'Please enter a task title before saving.';
      elements.formError.hidden = false;
      elements.title.focus();
      showNotification('A task title is required.', 'error');
      return;
    }
    const id = elements.taskId.value;
    const currentTask = id ? state.tasks.find((task) => task.id === id) : null;
    if (id && !currentTask) {
      elements.formError.textContent = 'This task could not be found. Close this form and try again.';
      elements.formError.hidden = false;
      return;
    }
    const task = {
      id: id || (window.crypto && window.crypto.randomUUID ? window.crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`),
      title,
      description: elements.description.value.trim(),
      category: elements.category.value,
      priority: elements.priority.value,
      dueDate: elements.dueDate.value,
      completed: currentTask ? currentTask.completed : false,
      createdAt: currentTask ? currentTask.createdAt : new Date().toISOString()
    };
    if (!validTask(task)) {
      elements.formError.textContent = 'Please check the task details and try again.';
      elements.formError.hidden = false;
      return;
    }
    const previousTasks = state.tasks;
    if (currentTask) state.tasks = state.tasks.map((item) => item.id === id ? task : item);
    else state.tasks = [task, ...state.tasks];
    if (!saveTasks()) {
      state.tasks = previousTasks;
      return;
    }
    closeTaskModal();
    renderTasks();
    showNotification(currentTask ? 'Task updated successfully.' : 'Task added successfully.');
  }

  function toggleTaskStatus(id, completed) {
    const task = state.tasks.find((item) => item.id === id);
    if (!task) return;
    task.completed = completed;
    if (!saveTasks()) {
      task.completed = !completed;
      renderTasks();
      return;
    }
    renderTasks();
    showNotification(completed ? 'Task completed. Great work!' : 'Task moved back to pending.');
  }

  function deleteTask(id) {
    const task = state.tasks.find((item) => item.id === id);
    if (!task || !window.confirm(`Delete "${task.title}"? This cannot be undone.`)) return;
    const previous = state.tasks;
    state.tasks = state.tasks.filter((item) => item.id !== id);
    if (!saveTasks()) {
      state.tasks = previous;
      renderTasks();
      return;
    }
    renderTasks();
    showNotification('Task deleted.');
  }

  function updateTheme(theme) {
    document.body.classList.toggle('light-theme', theme === 'light');
    const button = document.querySelector('#theme-toggle');
    const light = theme === 'light';
    button.setAttribute('aria-pressed', String(light));
    button.setAttribute('aria-label', `Switch to ${light ? 'dark' : 'light'} appearance`);
    document.querySelector('#theme-label').textContent = light ? 'Light appearance' : 'Dark appearance';
    const icon = document.querySelector('.theme-icon');
    icon.innerHTML = `<i data-lucide="${light ? 'sun' : 'moon'}"></i>`;
    document.querySelector('meta[name="theme-color"]').content = light ? '#f4f5fb' : '#10111d';
    createIcons();
    try {
      localStorage.setItem(THEME_KEY, JSON.stringify(theme));
    } catch (error) {
      console.error('TaskFlow could not save the selected theme.', error);
      showNotification('Theme changed, but could not be saved in browser storage.', 'error');
    }
  }

  function setView(view) {
    state.view = view;
    state.category = 'all';
    state.status = 'all';
    elements.categoryFilter.value = 'all';
    renderTasks();
    if (window.innerWidth <= 760) document.querySelector('#sidebar').classList.remove('mobile-open');
  }

  document.querySelectorAll('.nav-link').forEach((button) => {
    button.addEventListener('click', () => setView(button.dataset.view));
  });
  document.querySelectorAll('.filter-tab').forEach((button) => {
    button.addEventListener('click', () => {
      state.status = button.dataset.status;
      renderTasks();
    });
  });
  elements.categoryNav.addEventListener('click', (event) => {
    const button = event.target.closest('[data-category]');
    if (!button) return;
    state.view = 'all';
    state.category = state.category === button.dataset.category ? 'all' : button.dataset.category;
    elements.categoryFilter.value = state.category;
    renderTasks();
  });
  elements.categoryFilter.addEventListener('change', () => {
    state.category = elements.categoryFilter.value;
    state.view = 'all';
    renderTasks();
  });
  elements.priorityFilter.addEventListener('change', () => {
    state.priority = elements.priorityFilter.value;
    renderTasks();
  });
  elements.search.addEventListener('input', () => {
    state.search = elements.search.value;
    renderTasks();
  });
  elements.list.addEventListener('change', (event) => {
    if (!event.target.matches('.task-check')) return;
    toggleTaskStatus(event.target.closest('[data-task-id]').dataset.taskId, event.target.checked);
  });
  elements.list.addEventListener('click', (event) => {
    const card = event.target.closest('[data-task-id]');
    if (!card) return;
    const task = state.tasks.find((item) => item.id === card.dataset.taskId);
    if (!task) return;
    if (event.target.closest('.edit')) openTaskModal(task);
    if (event.target.closest('.delete')) deleteTask(task.id);
  });
  document.querySelector('#open-task-modal').addEventListener('click', () => openTaskModal());
  document.querySelector('#toolbar-add').addEventListener('click', () => openTaskModal());
  document.querySelector('#empty-add').addEventListener('click', () => openTaskModal());
  document.querySelector('#close-task-modal').addEventListener('click', closeTaskModal);
  document.querySelector('#cancel-task').addEventListener('click', closeTaskModal);
  elements.modal.addEventListener('click', (event) => {
    if (event.target === elements.modal) closeTaskModal();
  });
  elements.form.addEventListener('submit', submitTask);
  document.querySelector('#theme-toggle').addEventListener('click', () => {
    updateTheme(document.body.classList.contains('light-theme') ? 'dark' : 'light');
  });
  document.querySelector('#mobile-menu').addEventListener('click', () => {
    document.querySelector('#sidebar').classList.toggle('mobile-open');
  });
  document.querySelector('#add-category-filter').addEventListener('click', () => {
    document.querySelector('#category-filter').focus();
    document.querySelector('#category-filter').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !elements.modal.hidden) closeTaskModal();
    if (event.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) {
      event.preventDefault();
      elements.search.focus();
    }
  });

  const today = new Date();
  document.querySelector('#today-label').textContent = new Intl.DateTimeFormat(undefined, {
    weekday: 'long', month: 'long', day: 'numeric'
  }).format(today).toUpperCase();
  const hour = today.getHours();
  document.querySelector('#welcome-title').innerHTML = `${hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'}<span class="wave"> ✦</span>`;
  loadTasks();
  const savedTheme = safeRead(THEME_KEY, 'dark');
  updateTheme(savedTheme === 'light' ? 'light' : 'dark');
  renderTasks();
})();
