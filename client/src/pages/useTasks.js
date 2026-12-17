import { useCallback, useEffect, useState } from 'react';
import { deleteTask, listTasks, updateTask } from '../api/tasks.js';

// Loads one page of tasks for the given query and keeps it in state.
// All state updates are immutable (new arrays / objects, never push or mutate).
export default function useTasks(query) {
  const { status, course, page, limit } = query;
  const [data, setData] = useState({ items: [], page: 1, limit, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [version, setVersion] = useState(0);

  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    listTasks({ status, course, page, limit }, controller.signal)
      .then((result) => setData(result))
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [status, course, page, limit, version]);

  async function changeStatus(task, newStatus) {
    setBusyId(task.id);
    setError(null);
    try {
      const updated = await updateTask(task.id, { status: newStatus });
      if (status && status !== newStatus) {
        // The task no longer matches the status filter: reload the page.
        reload();
      } else {
        setData((prev) => ({
          ...prev,
          items: prev.items.map((t) => (t.id === updated.id ? updated : t)),
        }));
      }
    } catch (err) {
      setError(err);
    } finally {
      setBusyId(null);
    }
  }

  async function remove(task) {
    if (!window.confirm(`Delete task "${task.title}"?`)) return;
    setBusyId(task.id);
    setError(null);
    try {
      await deleteTask(task.id);
      setData((prev) => ({
        ...prev,
        items: prev.items.filter((t) => t.id !== task.id),
        total: prev.total - 1,
      }));
      reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusyId(null);
    }
  }

  return { data, loading, error, setError, busyId, reload, changeStatus, remove };
}
