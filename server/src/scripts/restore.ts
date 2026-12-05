import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { config } from '../config/env';
import { Admin } from '../models/Admin';
import { Manager } from '../models/Manager';
import { Team } from '../models/Team';
import { Player } from '../models/Player';
import { Auction } from '../models/Auction';
import { Bid } from '../models/Bid';
import { AuctionResult } from '../models/AuctionResult';
import { League } from '../models/League';
import { Season } from '../models/Season';
import { Fixture } from '../models/Fixture';
import { MatchResult } from '../models/MatchResult';
import { PlayerMatchStatistics } from '../models/PlayerMatchStatistics';

const COLLECTIONS: Array<{ name: string; model: mongoose.Model<any> }> = [
  { name: 'admins', model: Admin },
  { name: 'managers', model: Manager },
  { name: 'teams', model: Team },
  { name: 'players', model: Player },
  { name: 'auctions', model: Auction },
  { name: 'bids', model: Bid },
  { name: 'auctionresults', model: AuctionResult },
  { name: 'leagues', model: League },
  { name: 'seasons', model: Season },
  { name: 'fixtures', model: Fixture },
  { name: 'matchresults', model: MatchResult },
  { name: 'playermatchstatistics', model: PlayerMatchStatistics },
];

async function runRestore() {
  const args = process.argv.slice(2);
  const backupFolderArg = args.find((a) => !a.startsWith('--'));
  const confirmed = args.includes('--confirm');

  if (!backupFolderArg) {
    console.error('Usage: npm run restore -- <backup-directory-path> --confirm');
    process.exit(1);
  }

  const resolvedDir = path.isAbsolute(backupFolderArg)
    ? backupFolderArg
    : path.resolve(__dirname, '../../', backupFolderArg);

  if (!fs.existsSync(resolvedDir)) {
    console.error(`❌ Backup folder not found: ${resolvedDir}`);
    process.exit(1);
  }

  if (!confirmed) {
    console.warn(
      `⚠️ Dry-run verification mode for ${resolvedDir}. Re-run with "--confirm" to upsert documents non-destructively into MongoDB.`
    );
    const manifestPath = path.join(resolvedDir, 'manifest.json');
    if (fs.existsSync(manifestPath)) {
      console.log('Manifest:', fs.readFileSync(manifestPath, 'utf-8'));
    }
    return;
  }

  console.log(`🔄 Restoring non-destructively (upsert by _id) from: ${resolvedDir}`);
  try {
    await mongoose.connect(config.mongodbUri, { serverSelectionTimeoutMS: 8000 });

    for (const col of COLLECTIONS) {
      const filePath = path.join(resolvedDir, `${col.name}.json`);
      if (!fs.existsSync(filePath)) continue;

      const docs = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      if (!Array.isArray(docs) || docs.length === 0) {
        console.log(`  ⏭️ Skipped ${col.name} (0 records)`);
        continue;
      }

      const ops = docs
        .filter((d) => d && d._id)
        .map((doc) => ({
          updateOne: {
            filter: { _id: doc._id },
            update: { $setOnInsert: doc },
            upsert: true,
          },
        }));

      if (ops.length > 0) {
        await col.model.bulkWrite(ops, { ordered: false });
      }
      console.log(`  ✅ Restored/verified ${col.name}: ${ops.length} record(s)`);
    }

    console.log('\n🎉 Non-destructive database restore completed!');
  } catch (err: any) {
    console.error('❌ Restore failed:', err?.message || err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect().catch(() => {});
  }
}

runRestore();
