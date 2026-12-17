import { Link } from 'react-router';
import { STATUSES, STATUS_LABELS } from './statuses.js';

function formatDate(value) {
  if (!value) return null;
  return new Date(value).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function TaskItem({ task, showCourse, busy, onStatus, onDelete }) {
  return (
    <li className={`task task-${task.status}`}>
      <div className="task-main">
        <span className="task-title">{task.title}</span>
        <span className="task-meta">
          {showCourse && task.course && (
            <Link to={`/courses/${task.course.id}`} className="badge">
              {task.course.code}
            </Link>
          )}
          {task.dueDate && <span>due {formatDate(task.dueDate)}</span>}
        </span>
      </div>
      <div className="task-actions">
        <select
          aria-label={`Status of ${task.title}`}
          value={task.status}
          disabled={busy}
          onChange={(e) => onStatus(task, e.target.value)}
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
        <button type="button" className="danger" disabled={busy} onClick={() => onDelete(task)}>
          Delete
        </button>
      </div>
    </li>
  );
}
