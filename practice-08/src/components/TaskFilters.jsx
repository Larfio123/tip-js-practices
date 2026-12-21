import { priorities } from '../priorities.js';

export default function TaskFilters({ filters, categories, onChange }) {
  function field(name) {
    return {
      name, value: filters[name],
      onChange: event => onChange({ ...filters, [name]: event.target.value }),
    };
  }
  return (
    <section className="filters panel" aria-label="Фильтры">
      <div className="card-title">
        <h2>Фильтры сервера</h2>
        <button type="button" className="reset"
          onClick={() => onChange({ q: '', completed: '', priority: '', categoryId: '' })}>
          Сбросить фильтры
        </button>
      </div>
      <label>Поиск по названию
        <input type="search" maxLength={100} placeholder="Найти задачу" {...field('q')} />
      </label>
      <div className="fields">
        <label>Статус
          <select {...field('completed')}>
            <option value="">Все</option>
            <option value="false">В работе</option>
            <option value="true">Выполнена</option>
          </select>
        </label>
        <label>Приоритет
          <select {...field('priority')}>
            <option value="">Все</option>
            {Object.entries(priorities).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        <label>Категория
          <select {...field('categoryId')}>
            <option value="">Все</option>
            {categories.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
      </div>
    </section>
  );
}
