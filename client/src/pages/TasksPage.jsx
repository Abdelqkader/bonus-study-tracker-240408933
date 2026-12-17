import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { createCourse, deleteCourse, listCourses } from '../api/courses.js';
import { createTask } from '../api/tasks.js';
import CoursesPanel from '../components/CoursesPanel.jsx';
import Pager from '../components/Pager.jsx';
import { ErrorMessage, Loading } from '../components/StatusMessage.jsx';
import TaskForm from '../components/TaskForm.jsx';
import TaskList from '../components/TaskList.jsx';
import { STATUSES, STATUS_LABELS } from '../components/statuses.js';
import useTasks from './useTasks.js';

const LIMIT = 5;

export default function TasksPage() {
  // The filters live in the URL (?status=&course=&page=), so a refresh keeps them.
  const [searchParams, setSearchParams] = useSearchParams();
  const status = searchParams.get('status') ?? '';
  const course = searchParams.get('course') ?? '';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const tasks = useTasks({ status, course, page, limit: LIMIT });

  const [courses, setCourses] = useState([]);
  const [coursesError, setCoursesError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    listCourses(controller.signal)
      .then(setCourses)
      .catch((err) => {
        if (err.name !== 'AbortError') setCoursesError(err);
      });
    return () => controller.abort();
  }, []);

  function setFilter(name, value) {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) next.set(name, value);
      else next.delete(name);
      if (name !== 'page') next.delete('page');
      return next;
    });
  }

  async function addTask(task) {
    await createTask(task);
    if (page !== 1) setFilter('page', '');
    tasks.reload();
  }

  async function addCourse(form) {
    const created = await createCourse(form);
    setCourses((prev) => [...prev, created].sort((a, b) => a.code.localeCompare(b.code)));
  }

  async function removeCourse(c) {
    await deleteCourse(c.id);
    setCourses((prev) => prev.filter((x) => x.id !== c.id));
    if (course === c.id) setFilter('course', '');
  }

  return (
    <div className="layout">
      <main>
        <h2>Tasks</h2>
        <div className="filters">
          <label>
            Status
            <select value={status} onChange={(e) => setFilter('status', e.target.value)}>
              <option value="">All</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Course
            <select value={course} onChange={(e) => setFilter('course', e.target.value)}>
              <option value="">All</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code}
                </option>
              ))}
            </select>
          </label>
        </div>

        <ErrorMessage error={tasks.error} onClose={() => tasks.setError(null)} />
        {tasks.loading && tasks.data.items.length === 0 ? (
          <Loading />
        ) : (
          <>
            <TaskList
              tasks={tasks.data.items}
              busyId={tasks.busyId}
              onStatus={tasks.changeStatus}
              onDelete={tasks.remove}
            />
            <Pager
              page={tasks.data.page}
              limit={tasks.data.limit}
              total={tasks.data.total}
              onPage={(p) => setFilter('page', String(p))}
            />
          </>
        )}
      </main>

      <aside>
        <TaskForm courses={courses} onCreate={addTask} />
        <ErrorMessage error={coursesError} />
        <CoursesPanel courses={courses} onCreate={addCourse} onDelete={removeCourse} />
      </aside>
    </div>
  );
}
