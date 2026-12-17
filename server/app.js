import express from 'express';
import coursesRouter from './routes/courses.js';
import tasksRouter from './routes/tasks.js';
import notFound from './middleware/notFound.js';
import errorHandler from './middleware/errorHandler.js';

// app.js builds and exports the Express application.
// It does not connect to the database and does not listen (that is server.js).
const app = express();

// nginx is in front of the API: trust its X-Forwarded-* headers.
app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// One router per resource, mounted under /api/...
app.use('/api/courses', coursesRouter);
app.use('/api/tasks', tasksRouter);

// Unknown URLs, then the single error handler, always LAST.
app.use(notFound);
app.use(errorHandler);

export default app;
