import mongoose, { Schema, Document } from 'mongoose';

export type LeagueStatus = 'active' | 'completed' | 'archived';

export interface ILeague extends Document {
  name: string;
  logoUrl?: string;
  description?: string;
  status: LeagueStatus;
  createdAt: Date;
  updatedAt: Date;
}

const LeagueSchema = new Schema<ILeague>(
  {
    name: {
      type: String,
      required: [true, 'League name is required'],
      unique: true,
      trim: true,
    },
    logoUrl: {
      type: String,
      default: '🏆',
    },
    description: {
      type: String,
      default: 'Premier Football Championship League',
      trim: true,
    },
    status: {
      type: String,
      enum: ['active', 'completed', 'archived'],
      default: 'active',
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

export const League = mongoose.model<ILeague>('League', LeagueSchema);
