import type { SQLiteDatabase } from 'expo-sqlite';

export const DATABASE_NAME = 'prime-ai.db';

/** Bump together with a new branch in `migrate`. */
const SCHEMA_VERSION = 1;

/**
 * Schema note: the full analysis is kept as JSON in `payload` and the fields the
 * app actually queries are mirrored into typed columns. That keeps list, chart
 * and delta queries in SQL while letting the analysis result grow new fields
 * without a migration every time.
 */
export async function migrate(db: SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;

  if (version === 0) {
    await db.execAsync(`
      PRAGMA journal_mode = 'wal';

      CREATE TABLE scans (
        id                INTEGER PRIMARY KEY AUTOINCREMENT,
        created_at        INTEGER NOT NULL,
        prime_score       REAL    NOT NULL,
        body_type         TEXT    NOT NULL,
        is_prime          INTEGER NOT NULL,

        shoulders_cm      REAL    NOT NULL,
        chest_cm          REAL    NOT NULL,
        waist_cm          REAL    NOT NULL,
        hips_cm           REAL    NOT NULL,

        shoulder_to_waist REAL    NOT NULL,
        chest_to_waist    REAL    NOT NULL,
        waist_to_hip      REAL    NOT NULL,
        waist_to_height   REAL    NOT NULL,
        symmetry          REAL,
        posture           REAL    NOT NULL,

        body_fat_percent  REAL    NOT NULL,
        muscle_index      INTEGER NOT NULL,

        quality           REAL    NOT NULL,
        sex               TEXT    NOT NULL,
        height_cm         REAL    NOT NULL,
        weight_kg         REAL,

        photo_uri         TEXT,
        payload           TEXT    NOT NULL
      );

      CREATE INDEX scans_created_at_idx ON scans (created_at DESC);
    `);
    version = 1;
  }

  await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
}
