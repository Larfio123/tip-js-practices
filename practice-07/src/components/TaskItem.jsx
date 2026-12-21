import { priorities } from '../domain/task-service.js';

export default function TaskItem({ task, categoryName, onToggle, onEdit, onDelete }) {
  const { id, title, completed, priority } = task;
  return (
    <li data-id={id} className={completed ? 'done' : ''}>
      <div className="card-title">
        <h3>{title}</h3>
        <span className="state">{completed ? 'Выполнена' : 'В работе'}</span>
      </div>
      <div className="meta">
        <span>№{id}</span>
        <span>{categoryName}</span>
        <span className={priority}>{priorities[priority]} приоритет</span>
      </div>
      <div className="actions">
        <button type="button" onClick={() => onToggle(id)}>
          {completed ? 'Вернуть в работу' : 'Выполнить'}
        </button>
        <button type="button" onClick={() => onEdit(id)}>Редактировать</button>
        <button type="button" className="danger" onClick={() => onDelete(id)}>Удалить</button>
      </div>
    </li>
  );
}
