import { Schema, model, Document, Types, Model } from 'mongoose';

export interface ITeamMember {
  user: Types.ObjectId;
  joinedAt: Date;
}

export interface ITeam extends Document {
  name: string;
  description?: string;
  owner: Types.ObjectId;
  members: Types.DocumentArray<ITeamMember>;
  createdAt: Date;
  updatedAt: Date;
}

const teamSchema = new Schema<ITeam>(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    members: [
      {
        user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        joinedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

export const Team: Model<ITeam> = model<ITeam>('Team', teamSchema);
