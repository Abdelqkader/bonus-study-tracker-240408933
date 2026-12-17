import { Link, Route, Routes } from 'react-router';
import CoursePage from './pages/CoursePage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import TasksPage from './pages/TasksPage.jsx';

export default function App() {
  return (
    <>
      <header className="topbar">
        <Link to="/" className="brand">
          📚 Study Tracker
        </Link>
      </header>
      <Routes>
        <Route path="/" element={<TasksPage />} />
        <Route path="/courses/:id" element={<CoursePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  );
}
