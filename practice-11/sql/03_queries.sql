-- Q1. Задачи с названиями категорий.
SELECT t.id, t.title, t.completed, t.priority, t.category_id, c.name AS category_name
FROM public.tasks AS t
JOIN public.categories AS c ON c.id = t.category_id
ORDER BY t.id;

-- Q2. Открытые задачи высокого приоритета в категории 2.
SELECT id, title, completed, priority, category_id
FROM public.tasks
WHERE category_id = 2 AND priority = 'high' AND NOT completed
ORDER BY id;

-- Q3. Поиск фрагмента названия без учёта регистра.
SELECT id, title
FROM public.tasks
WHERE title ILIKE '%ПРОВЕР%'
ORDER BY id;

-- Q4. Считаем только задачи с непустым id.
SELECT c.id, c.name, count(t.id) AS total
FROM public.categories AS c
LEFT JOIN public.tasks AS t ON t.category_id = c.id
GROUP BY c.id, c.name
ORDER BY c.id;

-- Q5. Разбивка по статусу для каждой категории.
SELECT c.id, c.name,
       count(t.id) FILTER (WHERE t.completed) AS done,
       count(t.id) FILTER (WHERE NOT t.completed) AS pending
FROM public.categories AS c
LEFT JOIN public.tasks AS t ON t.category_id = c.id
GROUP BY c.id, c.name
ORDER BY c.id;

-- Q6. Отбираем группы после подсчёта задач.
SELECT c.id, c.name, count(t.id) AS total
FROM public.categories AS c
JOIN public.tasks AS t ON t.category_id = c.id
GROUP BY c.id, c.name
HAVING count(t.id) >= 4
ORDER BY c.id;

-- Q7. Имена полей совпадают с контрактом API.
SELECT id, title, completed, priority, category_id AS "categoryId"
FROM public.tasks
WHERE id = 4
ORDER BY id;
