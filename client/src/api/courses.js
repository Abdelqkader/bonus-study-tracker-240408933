import { request } from './request.js';

export function listCourses(signal) {
  return request('/courses', { signal });
}

export function getCourse(id, signal) {
  return request(`/courses/${encodeURIComponent(id)}`, { signal });
}

export function createCourse(course) {
  return request('/courses', { method: 'POST', body: course });
}

export function updateCourse(id, changes) {
  return request(`/courses/${encodeURIComponent(id)}`, { method: 'PATCH', body: changes });
}

export function deleteCourse(id) {
  return request(`/courses/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
