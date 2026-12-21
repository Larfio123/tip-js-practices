export default function TaskStats({ stats }) {
  const { total, completed, active } = stats;
  return (
    <section aria-label="Статистика" className="stats">
      <dl>
        <div><dt>Всего задач</dt><dd>{total}</dd></div>
        <div><dt>Выполнено</dt><dd>{completed}</dd></div>
        <div><dt>В работе</dt><dd>{active}</dd></div>
      </dl>
      <progress aria-label="Выполнено задач" value={completed} max={total || 1} />
    </section>
  );
}
