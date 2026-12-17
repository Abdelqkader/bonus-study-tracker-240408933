import mongoose from 'mongoose';
import { toJSONOptions } from './toJSON.js';

export const STATUSES = ['todo', 'doing', 'done'];

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [1, 'Title must not be empty'],
      maxlength: [120, 'Title must be at most 120 characters'],
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: [true, 'Course is required'],
    },
    status: {
      type: String,
      enum: { values: STATUSES, message: 'Status must be one of: todo, doing, done' },
      default: 'todo',
    },
    dueDate: {
      type: Date,
    },
  },
  { timestamps: true, toJSON: toJSONOptions },
);

// Listing filters by course and status and sorts by createdAt.
taskSchema.index({ course: 1, status: 1, createdAt: -1 });
taskSchema.index({ createdAt: -1 });

export default mongoose.model('Task', taskSchema);
