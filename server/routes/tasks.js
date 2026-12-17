import { Router } from 'express';
import mongoose from 'mongoose';
import Task, { STATUSES } from '../models/Task.js';
import Course from '../models/Course.js';
import HttpError from '../middleware/HttpError.js';
import pick from './pick.js';

const router = Router();
const CREATE_FIELDS = ['title', 'course', 'status', 'dueDate'];
const UPDATE_FIELDS = ['title', 'status', 'dueDate'];
const MAX_LIMIT = 50;
const COURSE_FIELDS = 'name code';

// Reads a positive integer query parameter or throws a 400.
function positiveInt(value, name, fallback) {
  if (value === undefined) return fallback;
  if (typeof value !== 'string' || !/^\d+$/.test(value) || Number(value) < 1) {
    throw new HttpError(400, `Invalid ${name}`, [{ field: name, message: `${name} must be a positive integer` }]);
  }
  return Number(value);
}

// GET /api/tasks?status=&course=&page=&limit=
router.get('/', async (req, res) => {
  const { status, course } = req.query;
  const filter = {};
  const details = [];

  if (status !== undefined) {
    if (!STATUSES.includes(status)) {
      details.push({ field: 'status', message: `status must be one of: ${STATUSES.join(', ')}` });
    } else {
      filter.status = status;
    }
  }
  if (course !== undefined) {
    if (typeof course !== 'string' || !mongoose.isValidObjectId(course)) {
      details.push({ field: 'course', message: 'course must be a valid id' });
    } else {
      filter.course = course;
    }
  }
  if (details.length > 0) throw new HttpError(400, 'Invalid query parameters', details);

  const page = positiveInt(req.query.page, 'page', 1);
  const limit = positiveInt(req.query.limit, 'limit', 10);
  if (limit > MAX_LIMIT) {
    throw new HttpError(400, 'Invalid limit', [{ field: 'limit', message: `limit must be at most ${MAX_LIMIT}` }]);
  }

  const [items, total] = await Promise.all([
    Task.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('course', COURSE_FIELDS),
    Task.countDocuments(filter),
  ]);

  res.json({ items, page, limit, total });
});

router.get('/:id', async (req, res) => {
  const task = await Task.findById(req.params.id).populate('course', COURSE_FIELDS);
  if (!task) throw new HttpError(404, 'Task not found');
  res.json(task);
});

router.post('/', async (req, res) => {
  const data = pick(req.body, CREATE_FIELDS);

  // Check the course first: a task must never point to a missing course.
  if (data.course !== undefined && data.course !== null && data.course !== '') {
    if (!mongoose.isValidObjectId(data.course)) {
      throw new HttpError(400, 'Invalid id', [{ field: 'course', message: 'course must be a valid id' }]);
    }
    const exists = await Course.exists({ _id: data.course });
    if (!exists) throw new HttpError(404, `Course ${data.course} does not exist`);
  }

  const task = await Task.create(data);
  await task.populate('course', COURSE_FIELDS);
  res.status(201).json(task);
});

router.patch('/:id', async (req, res) => {
  const task = await Task.findByIdAndUpdate(req.params.id, pick(req.body, UPDATE_FIELDS), {
    returnDocument: 'after',
    runValidators: true,
  }).populate('course', COURSE_FIELDS);
  if (!task) throw new HttpError(404, 'Task not found');
  res.json(task);
});

router.delete('/:id', async (req, res) => {
  const task = await Task.findByIdAndDelete(req.params.id);
  if (!task) throw new HttpError(404, 'Task not found');
  res.status(204).end();
});

export default router;
