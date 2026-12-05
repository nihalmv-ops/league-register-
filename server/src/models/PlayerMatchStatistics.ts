import mongoose, { Schema, Document } from 'mongoose';

export interface IPlayerMatchStatistics extends Document {
  fixtureId: mongoose.Types.ObjectId | string;
  seasonId?: mongoose.Types.ObjectId | string;
  playerId: mongoose.Types.ObjectId | string;
  playerName: string;
  playerPhotoUrl?: string;
  teamId: mongoose.Types.ObjectId | string;
  teamName: string;
  goals: number;
  assists: number;
  appearances: number;
  yellowCards: number;
  redCards: number;
  minutesPlayed?: number;
  createdAt: Date;
  updatedAt: Date;
}

const PlayerMatchStatisticsSchema = new Schema<IPlayerMatchStatistics>(
  {
    fixtureId: {
      type: Schema.Types.Mixed,
      ref: 'Fixture',
      required: true,
      index: true,
    },
    seasonId: {
      type: Schema.Types.Mixed,
      ref: 'Season',
      index: true,
    },
    playerId: {
      type: Schema.Types.Mixed,
      ref: 'Player',
      required: true,
      index: true,
    },
    playerName: {
      type: String,
      required: true,
      trim: true,
    },
    playerPhotoUrl: {
      type: String,
      default: null,
    },
    teamId: {
      type: Schema.Types.Mixed,
      ref: 'Team',
      required: true,
      index: true,
    },
    teamName: {
      type: String,
      required: true,
      trim: true,
    },
    goals: {
      type: Number,
      default: 0,
      min: 0,
    },
    assists: {
      type: Number,
      default: 0,
      min: 0,
    },
    appearances: {
      type: Number,
      default: 1,
      min: 0,
      max: 1,
    },
    yellowCards: {
      type: Number,
      default: 0,
      min: 0,
    },
    redCards: {
      type: Number,
      default: 0,
      min: 0,
    },
    minutesPlayed: {
      type: Number,
      default: 90,
      min: 0,
      max: 120,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index: unique player per fixture
PlayerMatchStatisticsSchema.index({ fixtureId: 1, playerId: 1 }, { unique: true });

export const PlayerMatchStatistics = mongoose.model<IPlayerMatchStatistics>(
  'PlayerMatchStatistics',
  PlayerMatchStatisticsSchema
);
