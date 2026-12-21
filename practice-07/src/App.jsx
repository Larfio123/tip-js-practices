import { useState } from 'react';
import { tasks as initialTasks, categories } from './data.js';
import { createInitialFilters } from './variant.js';
import TaskForm from './components/TaskForm.jsx';
import TaskFilters from './components/TaskFilters.jsx';
import TaskList from './components/TaskList.jsx';
import TaskStats from './components/TaskStats.jsx';
import { addTask, updateTask, removeTask, toggleTask, selectTasks, getTaskStats } from './domain/task-service.js';

export default function App() {
  const [tasks, setTasks] = useState(initialTasks);
  const [filters, setFilters] = useState(createInitialFilters);
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState('');
  const visibleTasks = selectTasks(tasks, filters);
  const stats = getTaskStats(tasks);
  const editingTask = tasks.find(task => task.id === editingId) ?? null;

  function save(value) {
    if (editingId === null) {
      setTasks(previous => {
        const nextId = previous.reduce((max, task) => Math.max(max, task.id), 0) + 1;
        return addTask(previous, value, nextId);
      });
      const visible = selectTasks([{ ...value, completed: false }], filters).length > 0;
      setMessage(visible ? 'Задача добавлена.' : 'Задача добавлена, но скрыта фильтрами.');
    } else {
      if (!editingTask) return false;
      setTasks(previous => updateTask(previous, editingId, value));
      setEditingId(null);
      setMessage('Изменения сохранены.');
    }
    return true;
  }

  function toggle(id) {
    setTasks(previous => toggleTask(previous, id));
    setMessage('Статус задачи №' + id + ' изменён.');
  }

  function remove(id) {
    if (!window.confirm('Удалить задачу №' + id + '?')) return;
    setTasks(previous => removeTask(previous, id));
    if (editingId === id) setEditingId(null);
    setMessage('Задача №' + id + ' удалена.');
  }

  function edit(id) {
    setEditingId(id);
    setMessage('');
  }

  return (
    <main>
      <header>
        <div><p className="course">ПР7 / React</p><h1>Мои задачи</h1></div>
        <TaskStats stats={stats} />
      </header>
      <div className="layout">
        <aside>
          <TaskForm key={editingId ?? 'create'} categories={categories}
            initialTask={editingTask} onSave={save} onCancel={() => edit(null)} />
          <p className="note">Задачи хранятся в памяти. После обновления страницы вернётся исходный список.</p>
        </aside>
        <div>
          <TaskFilters filters={filters} categories={categories}
            onChange={next => { setFilters(next); setMessage(''); }} />
          <p role="status">{message}</p>
          <TaskList tasks={visibleTasks} total={stats.total} categories={categories}
            onToggle={toggle} onEdit={edit} onDelete={remove} />
        </div>
      </div>
    </main>
  );
}
