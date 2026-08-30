import { Schema, model, Document, Types, Model } from 'mongoose';

export interface IAttachment extends Document {
  task: Types.ObjectId;
  uploadedBy: Types.ObjectId;
  fileName: string;
  filePath: string;
  mimeType: string;
  size: number;
  createdAt: Date;
  updatedAt: Date;
}

const attachmentSchema = new Schema<IAttachment>(
  {
    task: { type: Schema.Types.ObjectId, ref: 'Task', required: true },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    fileName: { type: String, required: true },
    filePath: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
  },
  { timestamps: true }
);

attachmentSchema.set('toJSON', {
  transform: (_doc, ret: any) => {
    ret.downloadUrl = `/api/attachments/${ret._id}/download`;
    delete ret.filePath;
    return ret;
  },
});

export const Attachment: Model<IAttachment> = model<IAttachment>('Attachment', attachmentSchema);
