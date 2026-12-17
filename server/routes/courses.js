import { Router } from 'express';
import Course from '../models/Course.js';
import Task from '../models/Task.js';
import HttpError from '../middleware/HttpError.js';
import pick from './pick.js';

const router = Router();
const FIELDS = ['name', 'code'];

// Express 5 forwards rejected promises to the error handler, so no try/catch is needed here.

router.get('/', async (req, res) => {
  const courses = await Course.find().sort({ code: 1 });
  res.json(courses);
});

router.get('/:id', async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) throw new HttpError(404, 'Course not found');
  res.json(course);
});

router.post('/', async (req, res) => {
  const course = await Course.create(pick(req.body, FIELDS));
  res.status(201).json(course);
});

router.patch('/:id', async (req, res) => {
  const course = await Course.findByIdAndUpdate(req.params.id, pick(req.body, FIELDS), {
    returnDocument: 'after',
    runValidators: true,
  });
  if (!course) throw new HttpError(404, 'Course not found');
  res.json(course);
});

router.delete('/:id', async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) throw new HttpError(404, 'Course not found');

  const taskCount = await Task.countDocuments({ course: course._id });
  if (taskCount > 0) {
    throw new HttpError(
      409,
      `Course ${course.code} still has ${taskCount} task(s). Delete its tasks first.`,
    );
  }

  await course.deleteOne();
  res.status(204).end();
});

export default router;
