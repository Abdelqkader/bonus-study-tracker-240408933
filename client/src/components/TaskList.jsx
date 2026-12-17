import TaskItem from './TaskItem.jsx';

export default function TaskList({ tasks, showCourse = true, busyId, onStatus, onDelete }) {
  if (tasks.length === 0) return <p className="empty">No tasks here yet.</p>;
  return (
    <ul className="tasks">
      {tasks.map((task) => (
        <TaskItem
          key={task.id}
          task={task}
          showCourse={showCourse}
          busy={busyId === task.id}
          onStatus={onStatus}
          onDelete={onDelete}
        />
      ))}
    </ul>
  );
}
