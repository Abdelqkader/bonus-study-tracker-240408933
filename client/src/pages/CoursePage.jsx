import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { deleteCourse, getCourse } from '../api/courses.js';
import { createTask } from '../api/tasks.js';
import Pager from '../components/Pager.jsx';
import { ErrorMessage, Loading } from '../components/StatusMessage.jsx';
import TaskForm from '../components/TaskForm.jsx';
import TaskList from '../components/TaskList.jsx';
import useTasks from './useTasks.js';

const LIMIT = 10;

export default function CoursePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [course, setCourse] = useState(null);
  const [courseError, setCourseError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [page, setPage] = useState(1);

  const tasks = useTasks({ course: id, page, limit: LIMIT });

  useEffect(() => {
    const controller = new AbortController();
    setCourse(null);
    setCourseError(null);
    setPage(1);
    getCourse(id, controller.signal)
      .then(setCourse)
      .catch((err) => {
        if (err.name !== 'AbortError') setCourseError(err);
      });
    return () => controller.abort();
  }, [id]);

  async function addTask(task) {
    await createTask(task);
    setPage(1);
    tasks.reload();
  }

  async function removeCourse() {
    if (!window.confirm(`Delete course ${course.code}?`)) return;
    setActionError(null);
    try {
      await deleteCourse(course.id);
      navigate('/');
    } catch (err) {
      // 409 when the course still has tasks: show the server's message.
      setActionError(err);
    }
  }

  if (courseError) {
    return (
      <div className="page">
        <ErrorMessage error={courseError} />
        <Link to="/">← Back to all tasks</Link>
      </div>
    );
  }
  if (!course) return <Loading text="Loading course…" />;

  return (
    <div className="layout">
      <main>
        <Link to="/">← All tasks</Link>
        <h2>
          <span className="badge">{course.code}</span> {course.name}
        </h2>
        <button type="button" className="danger" onClick={removeCourse}>
          Delete course
        </button>
        <ErrorMessage error={actionError} onClose={() => setActionError(null)} />

        <h3>Tasks of this course</h3>
        <ErrorMessage error={tasks.error} onClose={() => tasks.setError(null)} />
        {tasks.loading && tasks.data.items.length === 0 ? (
          <Loading />
        ) : (
          <>
            <TaskList
              tasks={tasks.data.items}
              showCourse={false}
              busyId={tasks.busyId}
              onStatus={tasks.changeStatus}
              onDelete={tasks.remove}
            />
            <Pager page={tasks.data.page} limit={tasks.data.limit} total={tasks.data.total} onPage={setPage} />
          </>
        )}
      </main>
      <aside>
        <TaskForm fixedCourse={course.id} onCreate={addTask} />
      </aside>
    </div>
  );
}
