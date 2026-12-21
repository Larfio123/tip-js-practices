import { useEffect, useRef, useState } from 'react';

export function useTaskData({ api, filters }) {
  const { q, completed, priority, categoryId } = filters;
  const [snapshot, setSnapshot] = useState({ tasks: [], categories: [], meta: { total: 0 } });
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [mutationError, setMutationError] = useState(null);
  const [pending, setPending] = useState(false);
  const [revision, setRevision] = useState(0);
  const [updatedAt, setUpdatedAt] = useState(null);
  const mounted = useRef(false);
  const write = useRef(null);

  // Запись принадлежит компоненту, а не отдельной выборке.
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      write.current?.abort();
      write.current = null;
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let current = true;
    async function load() {
      setStatus('loading');
      setError(null);
      try {
        const result = await api.loadInitialData(
          { q, completed, priority, categoryId }, { signal: controller.signal }
        );
        if (!current) return;
        setSnapshot(result);
        setUpdatedAt(new Date());
        setStatus('ready');
      } catch (reason) {
        if (!current || reason.kind === 'aborted') return;
        setError(reason);
        setStatus('error');
      }
    }
    load();
    return () => {
      current = false;
      controller.abort();
    };
  }, [api, q, completed, priority, categoryId, revision]);

  function refresh() {
    setRevision(previous => previous + 1);
  }

  async function mutate(operation) {
    if (!mounted.current || write.current) return false;
    const controller = new AbortController();
    write.current = controller;
    setPending(true);
    setMutationError(null);
    try {
      await operation({ signal: controller.signal });
      if (!mounted.current || write.current !== controller) return false;
      refresh();
      return true;
    } catch (reason) {
      if (mounted.current && write.current === controller && reason.kind !== 'aborted') {
        setMutationError(reason);
      }
      return false;
    } finally {
      if (write.current === controller) {
        write.current = null;
        if (mounted.current) setPending(false);
      }
    }
  }

  return {
    snapshot, status, error, mutationError, pending, updatedAt, refresh,
    saveTask: (id, value) => mutate(options => id === null
      ? api.createTask(value, options)
      : api.updateTask(id, value, options)),
    toggleTask: task => mutate(options => api.setTaskCompleted(task.id, !task.completed, options)),
    deleteTask: id => mutate(options => api.deleteTask(id, options)),
    resetData: () => mutate(options => api.resetDemoData(options)),
  };
}
