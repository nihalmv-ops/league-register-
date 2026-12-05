import mongoose, { Schema, Document } from 'mongoose';

export type MatchResultStatus = 'draft' | 'confirmed';

export interface IMatchResult extends Document {
  fixtureId: mongoose.Types.ObjectId | string;
  seasonId?: mongoose.Types.ObjectId | string;
  homeScore: number;
  awayScore: number;
  status: MatchResultStatus;
  confirmedAt?: Date;
  confirmedBy?: string;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const MatchResultSchema = new Schema<IMatchResult>(
  {
    fixtureId: {
      type: Schema.Types.Mixed,
      ref: 'Fixture',
      required: true,
      unique: true,
      index: true,
    },
    seasonId: {
      type: Schema.Types.Mixed,
      ref: 'Season',
      index: true,
    },
    homeScore: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    awayScore: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    status: {
      type: String,
      enum: ['draft', 'confirmed'],
      default: 'draft',
      index: true,
    },
    confirmedAt: {
      type: Date,
      default: null,
    },
    confirmedBy: {
      type: String,
      default: null,
    },
    notes: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

export const MatchResult = mongoose.model<IMatchResult>(
  'MatchResult',
  MatchResultSchema
);
