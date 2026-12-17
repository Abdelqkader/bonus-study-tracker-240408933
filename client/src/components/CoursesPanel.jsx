import { useState } from 'react';
import { Link } from 'react-router';
import { ErrorMessage } from './StatusMessage.jsx';

// Lists the courses, creates new ones and deletes them.
export default function CoursesPanel({ courses, onCreate, onDelete }) {
  const [form, setForm] = useState({ name: '', code: '' });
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
      await onCreate(form);
      setForm({ name: '', code: '' });
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  async function remove(course) {
    if (!window.confirm(`Delete course ${course.code}?`)) return;
    setError(null);
    try {
      await onDelete(course);
    } catch (err) {
      // For example 409: the course still has tasks.
      setError(err);
    }
  }

  return (
    <section className="card">
      <h3>Courses</h3>
      {courses.length === 0 ? (
        <p className="empty">No courses yet.</p>
      ) : (
        <ul className="courses">
          {courses.map((c) => (
            <li key={c.id}>
              <Link to={`/courses/${c.id}`}>
                <span className="badge">{c.code}</span> {c.name}
              </Link>
              <button type="button" className="danger small" onClick={() => remove(c)}>
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
      <form className="form" onSubmit={submit}>
        <input name="code" placeholder="Code (e.g. WEB101)" value={form.code} onChange={change} />
        <input name="name" placeholder="Name" value={form.name} onChange={change} />
        <button type="submit" disabled={saving}>
          {saving ? 'Adding…' : 'Add course'}
        </button>
      </form>
      <ErrorMessage error={error} onClose={() => setError(null)} />
    </section>
  );
}
