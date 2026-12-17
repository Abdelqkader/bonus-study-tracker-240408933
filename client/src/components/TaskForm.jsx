import { useState } from 'react';
import { ErrorMessage } from './StatusMessage.jsx';

const EMPTY = { title: '', course: '', dueDate: '' };

// Creates a task. When fixedCourse is given (course page), the course select is hidden.
export default function TaskForm({ courses = [], fixedCourse, onCreate }) {
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  function change(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const task = { title: form.title, course: fixedCourse ?? form.course };
      if (form.dueDate) task.dueDate = form.dueDate;
      await onCreate(task);
      setForm((prev) => ({ ...EMPTY, course: prev.course }));
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="card form" onSubmit={submit}>
      <h3>New task</h3>
      <input name="title" placeholder="What do you need to do?" value={form.title} onChange={change} />
      {!fixedCourse && (
        <select name="course" value={form.course} onChange={change} aria-label="Course">
          <option value="">Choose a course…</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code} – {c.name}
            </option>
          ))}
        </select>
      )}
      <label className="inline">
        Due date <input type="date" name="dueDate" value={form.dueDate} onChange={change} />
      </label>
      <button type="submit" disabled={saving}>
        {saving ? 'Adding…' : 'Add task'}
      </button>
      <ErrorMessage error={error} />
    </form>
  );
}
