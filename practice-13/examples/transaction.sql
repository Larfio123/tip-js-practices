\set ON_ERROR_STOP on
BEGIN;
SELECT id, completed FROM public.tasks WHERE id = 4;
UPDATE public.tasks SET completed = true WHERE id = 4
RETURNING id, completed;

-- Ожидается нарушение CHECK, SQLSTATE 23514.
\set ON_ERROR_STOP off
UPDATE public.tasks SET priority = 'invalid' WHERE id = 4;
\set failure :SQLSTATE
\set ON_ERROR_STOP on
\if :ERROR
  ROLLBACK;
\else
  COMMIT;
\endif
\echo SQLSTATE :failure
SELECT id, completed, priority FROM public.tasks WHERE id = 4;
