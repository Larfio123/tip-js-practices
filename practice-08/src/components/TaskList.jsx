import { priorities } from '../priorities.js';

function TaskItem({ disabled, task, categoryName, onToggle, onEdit, onDelete }) {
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
        <button disabled={disabled} type="button" onClick={() => onToggle(task)}>
          {completed ? 'Вернуть в работу' : 'Выполнить'}
        </button>
        <button disabled={disabled} type="button" onClick={() => onEdit(task)}>Редактировать</button>
        <button disabled={disabled} type="button" className="danger" onClick={() => onDelete(task)}>Удалить</button>
      </div>
    </li>
  );
}

export default function TaskList({ tasks, categories, disabled, onEdit, onToggle, onDelete }) {
  return (
    <ul aria-label="Задачи">
      {tasks.map(task => (
        <TaskItem key={task.id} task={task} disabled={disabled}
          categoryName={categories.find(item => item.id === task.categoryId)?.name}
          onEdit={onEdit} onToggle={onToggle} onDelete={onDelete} />
      ))}
    </ul>
  );
}
