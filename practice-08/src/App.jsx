import { useState } from 'react';
import { api, apiBaseUrl } from './config.js';
import { createInitialFilters } from './variant.js';
import { useTaskData } from './hooks/useTaskData.js';
import TaskForm from './components/TaskForm.jsx';
import TaskFilters from './components/TaskFilters.jsx';
import TaskList from './components/TaskList.jsx';

export default function App() {
  const [filters, setFilters] = useState(createInitialFilters);
  // Снимок редактируемой записи сохраняется даже при её исчезновении из выборки.
  const [editingTask, setEditingTask] = useState(null);
  const [notice, setNotice] = useState('');
  const data = useTaskData({ api, filters });
  const { tasks, categories, meta } = data.snapshot;
  const disabled = data.pending || data.status !== 'ready';
  async function save(value) {
    setNotice('');
    const saved = await data.saveTask(editingTask?.id ?? null, value);
    if (saved) { setEditingTask(null); setNotice('Задача сохранена на сервере.'); }
    return saved;
  }
  async function toggle(task) {
    setNotice('');
    if (await data.toggleTask(task)) {
      // Черновик названия не сбрасывается; PATCH формы не отправляет completed.
      setNotice('Статус сохранён.');
    }
  }
  async function remove(task) {
    if (!window.confirm(`Удалить «${task.title}»?`)) return;
    setNotice('');
    if (await data.deleteTask(task.id)) {
      if (editingTask?.id === task.id) setEditingTask(null);
      setNotice('Задача удалена.');
    }
  }
  async function reset() {
    if (!window.confirm('Восстановить учебный набор? Текущие изменения будут потеряны.')) return;
    setNotice('');
    if (await data.resetData()) { setEditingTask(null); setNotice('Учебный набор восстановлен.'); }
  }
  const completed = tasks.filter(task => task.completed).length;
  return (
    <main>
      <header>
        <div>
          <p className="course">ПР8 / React + HTTP API</p>
          <h1>Мои задачи</h1>
          <p className="note">{apiBaseUrl}</p>
        </div>
        <section className="stats" aria-label="Последняя полученная выборка">
          <dl>
            <div><dt>В выборке</dt><dd>{meta.total}</dd></div>
            <div><dt>Выполнено</dt><dd>{completed}</dd></div>
            <div><dt>В работе</dt><dd>{meta.total - completed}</dd></div>
          </dl>
          <progress aria-label="Выполнено в выборке" value={completed} max={meta.total || 1} />
          <p className="stamp">{data.updatedAt
            ? 'Последнее обновление в ' + data.updatedAt.toLocaleTimeString('ru-RU')
            : 'Данные ещё не получены'}</p>
        </section>
      </header>
      <div className="layout">
        <aside>
          {categories.length > 0 && (
            <TaskForm key={editingTask?.id ?? 'new'} categories={categories}
              initialTask={editingTask} onSave={save} onCancel={() => setEditingTask(null)}
              disabled={disabled} />
          )}
          <div className="tools">
            <button type="button" onClick={data.refresh}>Обновить список</button>
            <button type="button" disabled={disabled} onClick={reset}>Восстановить набор</button>
          </div>
          <p className="note">Задачи хранятся в памяти учебного сервера до его перезапуска.</p>
          <p role="status">{data.pending ? 'Сохранение…' : notice}</p>
          {data.mutationError && (
            <p role="alert" className="write-error">
              Изменение не подтверждено. {data.mutationError.message}
              {' '}Перед повтором обновите список.
            </p>
          )}
        </aside>
        <div>
          <TaskFilters filters={filters} categories={categories}
            onChange={next => { setFilters(next); setNotice(''); }} />
          <section aria-busy={data.status === 'loading'} data-status={data.status}>
            <h2>Результат запроса</h2>
            {data.status === 'loading' && <p className="note">Загрузка… Данные могут быть устаревшими.</p>}
            {data.status === 'error' && (
              <p role="alert" className="read-error">Не удалось обновить список. {data.error.message}
                {data.updatedAt && ' Показаны последние полученные данные.'} Нажмите «Обновить список».
              </p>
            )}
            {data.status === 'ready' && !tasks.length && <p className="empty">По выбранным условиям задач нет.</p>}
            <TaskList tasks={tasks} categories={categories} disabled={disabled}
              onEdit={task => { setNotice(''); setEditingTask(task); }} onToggle={toggle} onDelete={remove} />
          </section>
        </div>
      </div>
    </main>
  );
}
