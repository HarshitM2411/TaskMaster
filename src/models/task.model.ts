import { Schema, model, Document, Types, Model } from 'mongoose';

export type TaskStatus = 'open' | 'in-progress' | 'completed';

export interface ITask extends Document {
  title: string;
  description?: string;
  dueDate?: Date;
  status: TaskStatus;
  team: Types.ObjectId;
  createdBy: Types.ObjectId;
  assignee?: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const taskSchema = new Schema<ITask>(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    dueDate: { type: Date },
    status: {
      type: String,
      enum: ['open', 'in-progress', 'completed'],
      default: 'open',
    },
    team: { type: Schema.Types.ObjectId, ref: 'Team', required: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    assignee: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

taskSchema.index({ team: 1, createdAt: -1 });
taskSchema.index({ assignee: 1 });

export const Task: Model<ITask> = model<ITask>('Task', taskSchema);
