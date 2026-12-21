import { useState } from 'react';
import { priorities, validateTaskDraft } from '../domain/task-service.js';

export default function TaskForm({ categories, initialTask, onSave, onCancel }) {
  const empty = { title: '', priority: 'medium', categoryId: String(categories[0].id) };
  const [draft, setDraft] = useState(() => initialTask ? {
    title: initialTask.title, priority: initialTask.priority, categoryId: String(initialTask.categoryId),
  } : empty);
  const [errors, setErrors] = useState({});

  function field(name) {
    return {
      name,
      value: draft[name],
      'aria-invalid': Boolean(errors[name]),
      'aria-describedby': name + '-error',
      onChange(event) {
        const value = event.target.value;
        setDraft(previous => ({ ...previous, [name]: value }));
        setErrors(previous => ({ ...previous, [name]: '', save: '' }));
      },
    };
  }

  function submit(event) {
    event.preventDefault();
    const result = validateTaskDraft(draft, categories);
    setErrors(result.errors);
    if (!result.valid) return;
    if (onSave(result.value)) setDraft(empty);
    else setErrors({ save: 'Задача больше не существует. Отмените редактирование.' });
  }

  return (
    <form className="panel" noValidate onSubmit={submit} aria-labelledby="editor">
      <h2 id="editor">{initialTask ? 'Редактирование №' + initialTask.id : 'Новая задача'}</h2>
      <label>Название
        <input {...field('title')} autoFocus={Boolean(initialTask)} placeholder="Что нужно сделать?" />
      </label>
      <small id="title-error" role="alert">{errors.title}</small>
      <label>Приоритет
        <select {...field('priority')}>
          {Object.entries(priorities).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
      </label>
      <small id="priority-error" role="alert">{errors.priority}</small>
      <label>Категория
        <select {...field('categoryId')}>
          {categories.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>
      <small id="categoryId-error" role="alert">{errors.categoryId}</small>
      {errors.save && <p role="alert">{errors.save}</p>}
      <button className="primary" type="submit">{initialTask ? 'Сохранить' : 'Добавить задачу'}</button>
      {initialTask && <button type="button" onClick={onCancel}>Отменить</button>}
    </form>
  );
}
