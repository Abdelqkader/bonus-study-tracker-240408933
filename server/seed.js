// Inserts a few courses and tasks. Safe to run many times: it upserts by
// course code and by (course, title), so it never creates duplicates.
//   docker compose exec api node seed.js
//   npm run seed            (development, reads server/.env)
import mongoose from 'mongoose';
import Course from './models/Course.js';
import Task from './models/Task.js';

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error('MONGODB_URI is not set');
  process.exit(1);
}

const courses = [
  { code: 'CMP309', name: 'Web Programming' },
  { code: 'CMP307', name: 'Database Management Systems' },
  { code: 'CMP301', name: 'Operating Systems' },
];

const tasks = [
  { course: 'CMP309', title: 'Read the Express routing docs', status: 'done' },
  { course: 'CMP309', title: 'Write the central error handler', status: 'done' },
  { course: 'CMP309', title: 'Build the client Docker image', status: 'doing' },
  { course: 'CMP309', title: 'Write the README evidence', status: 'todo', dueDate: '2026-12-17' },
  { course: 'CMP307', title: 'Finish the project delivery report', status: 'doing', dueDate: '2026-12-21' },
  { course: 'CMP307', title: 'Record the demo video', status: 'todo', dueDate: '2026-12-20' },
  { course: 'CMP307', title: 'Revise normalisation', status: 'todo' },
  { course: 'CMP301', title: 'Summarise chapter 8: memory management', status: 'todo' },
  { course: 'CMP301', title: 'Practise page replacement exercises', status: 'todo' },
];

try {
  await mongoose.connect(uri);

  const idByCode = {};
  for (const c of courses) {
    const doc = await Course.findOneAndUpdate(
      { code: c.code },
      { $setOnInsert: c },
      { upsert: true, returnDocument: 'after', runValidators: true },
    );
    idByCode[c.code] = doc._id;
  }

  let created = 0;
  for (const t of tasks) {
    const { course, ...fields } = t;
    const result = await Task.updateOne(
      { course: idByCode[course], title: t.title },
      { $setOnInsert: { ...fields, course: idByCode[course] } },
      { upsert: true, runValidators: true },
    );
    created += result.upsertedCount;
  }

  console.log(`Seed done: ${courses.length} courses ensured, ${created} new task(s) inserted.`);
} catch (err) {
  console.error('Seed failed:', err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
