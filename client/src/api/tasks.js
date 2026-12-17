import { request, toQuery } from './request.js';

// Returns { items, page, limit, total }.
export function listTasks({ status, course, page, limit } = {}, signal) {
  return request(`/tasks${toQuery({ status, course, page, limit })}`, { signal });
}

export function createTask(task) {
  return request('/tasks', { method: 'POST', body: task });
}

export function updateTask(id, changes) {
  return request(`/tasks/${encodeURIComponent(id)}`, { method: 'PATCH', body: changes });
}

export function deleteTask(id) {
  return request(`/tasks/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
