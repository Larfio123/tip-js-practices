BEGIN;
INSERT INTO public.categories (name) VALUES ('Без задач');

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

-- Дополнительное задание. Категории без задач.
SELECT c.id, c.name
FROM public.categories AS c
WHERE NOT EXISTS (
    SELECT 1 FROM public.tasks AS t WHERE t.category_id = c.id
)
ORDER BY c.id;

ROLLBACK;

SELECT c.id, c.name
FROM public.categories AS c
WHERE NOT EXISTS (
    SELECT 1 FROM public.tasks AS t WHERE t.category_id = c.id
)
ORDER BY c.id;
