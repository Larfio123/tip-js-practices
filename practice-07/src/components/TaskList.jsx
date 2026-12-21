import TaskItem from './TaskItem.jsx';

export default function TaskList({ tasks, categories, onToggle, onEdit, onDelete, total }) {
  return (
    <section aria-label="Список задач">
      <h2>Найдено задач <span className="count">{tasks.length}</span></h2>
      {tasks.length ? (
        <ul>
          {tasks.map(task => (
            <TaskItem key={task.id} task={task}
              categoryName={categories.find(item => item.id === task.categoryId)?.name}
              onToggle={onToggle} onEdit={onEdit} onDelete={onDelete} />
          ))}
        </ul>
      ) : (
        <p className="empty">{total === 0 ? 'Задач пока нет. Добавьте первую задачу.' :
          'Совпадений нет. Измените условия поиска или сбросьте фильтры.'}</p>
      )}
    </section>
  );
}
