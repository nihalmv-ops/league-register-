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

async function runBackup() {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupRoot = path.resolve(__dirname, '../../backups');
  const targetDir = path.join(backupRoot, `backup-${timestamp}`);

  console.log('🛡️ Starting non-destructive MongoDB backup...');
  try {
    await mongoose.connect(config.mongodbUri, { serverSelectionTimeoutMS: 8000 });
    fs.mkdirSync(targetDir, { recursive: true });

    const manifest: Record<string, number> = {};
    for (const col of COLLECTIONS) {
      // Export raw documents via .lean() so hashes and references stay intact for disaster recovery
      const docs = await col.model.find().lean();
      manifest[col.name] = docs.length;
      fs.writeFileSync(
        path.join(targetDir, `${col.name}.json`),
        JSON.stringify(docs, null, 2),
        'utf-8'
      );
      console.log(`  ✅ Exported ${col.name}: ${docs.length} document(s)`);
    }

    fs.writeFileSync(
      path.join(targetDir, 'manifest.json'),
      JSON.stringify(
        {
          createdAt: new Date().toISOString(),
          collections: manifest,
        },
        null,
        2
      ),
      'utf-8'
    );

    console.log(`\n🎉 Backup completed safely at: ${targetDir}`);
  } catch (err: any) {
    console.error('❌ Backup failed:', err?.message || err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect().catch(() => {});
  }
}

runBackup();
