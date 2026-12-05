import mongoose, { Schema, Document } from 'mongoose';

export type LeagueFormat = 'single-round-robin' | 'double-round-robin';
export type SeasonStatus = 'upcoming' | 'active' | 'completed';

export interface IPointsRules {
  win: number;
  draw: number;
  loss: number;
}

export interface ISeason extends Document {
  leagueId: mongoose.Types.ObjectId | string;
  name: string;
  year: string;
  participatingTeamIds: (mongoose.Types.ObjectId | string)[];
  format: LeagueFormat;
  pointsRules: IPointsRules;
  status: SeasonStatus;
  isFixturesFinalized: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const PointsRulesSchema = new Schema<IPointsRules>(
  {
    win: { type: Number, default: 3, min: 0 },
    draw: { type: Number, default: 1, min: 0 },
    loss: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

const SeasonSchema = new Schema<ISeason>(
  {
    leagueId: {
      type: Schema.Types.Mixed,
      ref: 'League',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      default: 'Season 2026-27',
    },
    year: {
      type: String,
      required: true,
      trim: true,
      default: '2026-27',
    },
    participatingTeamIds: [
      {
        type: Schema.Types.Mixed,
        ref: 'Team',
      },
    ],
    format: {
      type: String,
      enum: ['single-round-robin', 'double-round-robin'],
      default: 'single-round-robin',
    },
    pointsRules: {
      type: PointsRulesSchema,
      default: () => ({ win: 3, draw: 1, loss: 0 }),
    },
    status: {
      type: String,
      enum: ['upcoming', 'active', 'completed'],
      default: 'active',
      index: true,
    },
    isFixturesFinalized: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

SeasonSchema.index({ leagueId: 1, year: 1 });

export const Season = mongoose.model<ISeason>('Season', SeasonSchema);
