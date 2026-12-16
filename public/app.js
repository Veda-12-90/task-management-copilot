const createForm = document.querySelector('#create-task-form');
const taskList = document.querySelector('#task-list');
const statusMessage = document.querySelector('#status-message');
const editDialog = document.querySelector('#edit-dialog');
const editForm = document.querySelector('#edit-task-form');
const tasksById = new Map();

function showMessage(message) {
  statusMessage.textContent = message;
}

async function request(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });

  if (response.status === 204) {
    return null;
  }

  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.error?.message ?? 'The request could not be completed.');
  }

  return result;
}

function createTaskCard(task) {
  const item = document.createElement('li');
  item.className = 'task-card';

  const title = document.createElement('h3');
  title.textContent = task.title;

  const description = document.createElement('p');
  description.textContent = task.description || 'No description provided.';

  const priority = document.createElement('p');
  priority.className = 'priority-badge';
  priority.textContent = `Priority: ${task.priority}`;

  const actions = document.createElement('div');
  actions.className = 'task-actions';

  const editButton = document.createElement('button');
  editButton.type = 'button';
  editButton.dataset.action = 'edit';
  editButton.dataset.taskId = String(task.id);
  editButton.textContent = 'Edit';

  const deleteButton = document.createElement('button');
  deleteButton.type = 'button';
  deleteButton.className = 'delete-button';
  deleteButton.dataset.action = 'delete';
  deleteButton.dataset.taskId = String(task.id);
  deleteButton.textContent = 'Delete';

  actions.append(editButton, deleteButton);
  item.append(title, description, priority, actions);
  return item;
}

async function loadTasks() {
  const result = await request('/api/tasks');
  tasksById.clear();
  taskList.replaceChildren();

  for (const task of result.tasks) {
    tasksById.set(String(task.id), task);
    taskList.append(createTaskCard(task));
  }

  if (result.tasks.length === 0) {
    const emptyMessage = document.createElement('li');
    emptyMessage.textContent = 'No tasks yet. Create one above.';
    taskList.append(emptyMessage);
  }
}

createForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const formData = new FormData(createForm);

  try {
    await request('/api/tasks', {
      method: 'POST',
      body: JSON.stringify({
        title: formData.get('title'),
        description: formData.get('description'),
        priority: formData.get('priority'),
      }),
    });
    createForm.reset();
    await loadTasks();
    showMessage('Task created.');
  } catch (error) {
    showMessage(error.message);
  }
});

taskList.addEventListener('click', async (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) {
    return;
  }

  const taskId = button.dataset.taskId;
  if (button.dataset.action === 'edit') {
    const task = tasksById.get(taskId);
    if (!task) {
      showMessage('This task is no longer available. Refresh the list and try again.');
      return;
    }

    editForm.elements.id.value = task.id;
    editForm.elements.title.value = task.title;
    editForm.elements.description.value = task.description;
    editForm.elements.priority.value = task.priority;
    editDialog.showModal();
    return;
  }

  if (button.dataset.action === 'delete' && window.confirm('Delete this task?')) {
    try {
      await request(`/api/tasks/${taskId}`, { method: 'DELETE' });
      await loadTasks();
      showMessage('Task deleted.');
    } catch (error) {
      showMessage(error.message);
    }
  }
});

editForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const formData = new FormData(editForm);
  const taskId = formData.get('id');

  try {
    await request(`/api/tasks/${taskId}`, {
      method: 'PATCH',
      body: JSON.stringify({
        title: formData.get('title'),
        description: formData.get('description'),
        priority: formData.get('priority'),
      }),
    });
    editDialog.close();
    await loadTasks();
    showMessage('Task updated.');
  } catch (error) {
    showMessage(error.message);
  }
});

document.querySelector('#cancel-edit').addEventListener('click', () => {
  editDialog.close();
});

document.querySelector('#refresh-tasks').addEventListener('click', async () => {
  try {
    await loadTasks();
    showMessage('Task list refreshed.');
  } catch (error) {
    showMessage(error.message);
  }
});

loadTasks().catch((error) => showMessage(error.message));
