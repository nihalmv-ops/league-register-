import mongoose, { Schema, Document } from 'mongoose';

export type FixtureStatus =
  | 'scheduled'
  | 'live'
  | 'in_progress'
  | 'completed'
  | 'postponed'
  | 'cancelled';

export interface IFixture extends Document {
  leagueId?: mongoose.Types.ObjectId | string;
  seasonId?: mongoose.Types.ObjectId | string;
  round: number | string;
  matchNumber: number;
  homeTeamId: mongoose.Types.ObjectId | string;
  awayTeamId: mongoose.Types.ObjectId | string;
  homeTeamName?: string;
  awayTeamName?: string;
  homeTeamLogo?: string;
  awayTeamLogo?: string;
  homeTeam?: any;
  awayTeam?: any;
  matchDate: Date;
  kickoffTime?: string;
  venue: string;
  status: FixtureStatus;
  isBye: boolean;
  score?: {
    home: number;
    away: number;
  };
  isConfirmed?: boolean;
  confirmedAt?: Date;
  referee?: string;
  createdAt: Date;
  updatedAt: Date;
}

const FixtureSchema = new Schema<IFixture>(
  {
    leagueId: {
      type: Schema.Types.Mixed,
      ref: 'League',
      index: true,
    },
    seasonId: {
      type: Schema.Types.Mixed,
      ref: 'Season',
      index: true,
    },
    round: {
      type: Schema.Types.Mixed,
      required: true,
      default: 1,
      index: true,
    },
    matchNumber: {
      type: Number,
      required: true,
    },
    homeTeamId: {
      type: Schema.Types.Mixed,
      ref: 'Team',
      required: true,
    },
    awayTeamId: {
      type: Schema.Types.Mixed,
      ref: 'Team',
      required: true,
    },
    homeTeamName: { type: String },
    awayTeamName: { type: String },
    homeTeamLogo: { type: String },
    awayTeamLogo: { type: String },
    matchDate: {
      type: Date,
      required: true,
      default: () => new Date(),
    },
    kickoffTime: {
      type: String,
      default: '19:00',
    },
    venue: {
      type: String,
      required: true,
      default: 'Main Stadium',
    },
    status: {
      type: String,
      enum: ['scheduled', 'live', 'in_progress', 'completed', 'postponed', 'cancelled'],
      default: 'scheduled',
      index: true,
    },
    isBye: {
      type: Boolean,
      default: false,
    },
    score: {
      home: { type: Number, default: 0 },
      away: { type: Number, default: 0 },
    },
    isConfirmed: {
      type: Boolean,
      default: false,
      index: true,
    },
    confirmedAt: {
      type: Date,
      default: null,
    },
    referee: {
      type: String,
      default: 'Official Match Referee',
    },
  },
  {
    timestamps: true,
  }
);

// Virtual getters for backward compatibility with Phase 1
FixtureSchema.virtual('homeTeam').get(function () {
  return this.homeTeamId;
});
FixtureSchema.virtual('awayTeam').get(function () {
  return this.awayTeamId;
});

// Composite indexes for fast matchday queries and duplicate prevention
FixtureSchema.index({ seasonId: 1, round: 1, homeTeamId: 1, awayTeamId: 1 });
FixtureSchema.index({ seasonId: 1, round: 1, matchNumber: 1 });

export const Fixture = mongoose.model<IFixture>('Fixture', FixtureSchema);
