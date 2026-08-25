import type { SQLiteDatabase } from 'expo-sqlite';
import { Directory, File, Paths } from 'expo-file-system';

import type { AnalysisResult, AnalysisWarning, BodyTypeId, Sex } from '../analysis/types';

/** A stored scan: the queryable summary plus the full result. */
export interface ScanRecord {
  id: number;
  createdAt: number;
  primeScore: number;
  bodyType: BodyTypeId;
  isPrime: boolean;
  shouldersCm: number;
  chestCm: number;
  waistCm: number;
  hipsCm: number;
  shoulderToWaist: number;
  chestToWaist: number;
  waistToHip: number;
  waistToHeight: number;
  symmetry: number | null;
  posture: number;
  bodyFatPercent: number;
  muscleIndex: number;
  quality: number;
  sex: Sex;
  heightCm: number;
  weightKg: number | null;
  photoUri: string | null;
  warnings: AnalysisWarning[];
  result: AnalysisResult;
}

interface ScanRow {
  id: number;
  created_at: number;
  prime_score: number;
  body_type: string;
  is_prime: number;
  shoulders_cm: number;
  chest_cm: number;
  waist_cm: number;
  hips_cm: number;
  shoulder_to_waist: number;
  chest_to_waist: number;
  waist_to_hip: number;
  waist_to_height: number;
  symmetry: number | null;
  posture: number;
  body_fat_percent: number;
  muscle_index: number;
  quality: number;
  sex: string;
  height_cm: number;
  weight_kg: number | null;
  photo_uri: string | null;
  payload: string;
}

const PHOTO_DIRECTORY = 'scans';

function photoDirectory(): Directory {
  const directory = new Directory(Paths.document, PHOTO_DIRECTORY);
  if (!directory.exists) directory.create();
  return directory;
}

/**
 * Camera output lands in the cache directory, which the OS may reclaim at any
 * time. A saved scan keeps its photo, so it is copied into document storage
 * under a name derived from the capture time.
 */
async function persistPhoto(sourceUri: string, createdAt: number): Promise<string | null> {
  try {
    const source = new File(sourceUri);
    if (!source.exists) return null;

    const target = new File(photoDirectory(), `${createdAt}.jpg`);
    if (target.exists) target.delete();
    await source.copy(target);
    return target.uri;
  } catch {
    // A missing photo degrades the history thumbnail; it must not lose the scan.
    return null;
  }
}

function toRecord(row: ScanRow): ScanRecord {
  const result = JSON.parse(row.payload) as AnalysisResult;
  return {
    id: row.id,
    createdAt: row.created_at,
    primeScore: row.prime_score,
    bodyType: row.body_type as BodyTypeId,
    isPrime: row.is_prime === 1,
    shouldersCm: row.shoulders_cm,
    chestCm: row.chest_cm,
    waistCm: row.waist_cm,
    hipsCm: row.hips_cm,
    shoulderToWaist: row.shoulder_to_waist,
    chestToWaist: row.chest_to_waist,
    waistToHip: row.waist_to_hip,
    waistToHeight: row.waist_to_height,
    symmetry: row.symmetry,
    posture: row.posture,
    bodyFatPercent: row.body_fat_percent,
    muscleIndex: row.muscle_index,
    quality: row.quality,
    sex: row.sex as Sex,
    heightCm: row.height_cm,
    weightKg: row.weight_kg,
    photoUri: row.photo_uri,
    warnings: result.quality.warnings,
    result,
  };
}

export async function insertScan(db: SQLiteDatabase, result: AnalysisResult): Promise<ScanRecord> {
  const photoUri = result.photoUri ? await persistPhoto(result.photoUri, result.createdAt) : null;
  const stored: AnalysisResult = { ...result, photoUri: photoUri ?? undefined };
  const m = stored.measurements;
  const r = stored.ratios;

  const inserted = await db.runAsync(
    `INSERT INTO scans (
       created_at, prime_score, body_type, is_prime,
       shoulders_cm, chest_cm, waist_cm, hips_cm,
       shoulder_to_waist, chest_to_waist, waist_to_hip, waist_to_height, symmetry, posture,
       body_fat_percent, muscle_index, quality,
       sex, height_cm, weight_kg, photo_uri, payload
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    stored.createdAt,
    stored.primeScore,
    stored.bodyType.id,
    stored.bodyType.isPrime ? 1 : 0,
    m.shoulders.circumferenceCm,
    m.chest.circumferenceCm,
    m.waist.circumferenceCm,
    m.hips.circumferenceCm,
    r.shoulderToWaist,
    r.chestToWaist,
    r.waistToHip,
    r.waistToHeight,
    r.symmetry,
    r.posture,
    stored.estimates.bodyFatPercent,
    stored.estimates.muscleIndex,
    stored.quality.score,
    stored.subject.sex,
    stored.subject.heightCm,
    stored.subject.weightKg ?? null,
    photoUri,
    JSON.stringify(stored),
  );

  const row = await db.getFirstAsync<ScanRow>('SELECT * FROM scans WHERE id = ?', inserted.lastInsertRowId);
  if (!row) throw new Error('Scan disappeared immediately after insert.');
  return toRecord(row);
}

export async function listScans(db: SQLiteDatabase, limit?: number): Promise<ScanRecord[]> {
  const rows = limit
    ? await db.getAllAsync<ScanRow>('SELECT * FROM scans ORDER BY created_at DESC LIMIT ?', limit)
    : await db.getAllAsync<ScanRow>('SELECT * FROM scans ORDER BY created_at DESC');
  return rows.map(toRecord);
}

export async function getScan(db: SQLiteDatabase, id: number): Promise<ScanRecord | null> {
  const row = await db.getFirstAsync<ScanRow>('SELECT * FROM scans WHERE id = ?', id);
  return row ? toRecord(row) : null;
}

export async function deleteScan(db: SQLiteDatabase, id: number): Promise<void> {
  const row = await db.getFirstAsync<{ photo_uri: string | null }>(
    'SELECT photo_uri FROM scans WHERE id = ?',
    id,
  );
  await db.runAsync('DELETE FROM scans WHERE id = ?', id);
  if (row?.photo_uri) {
    try {
      const file = new File(row.photo_uri);
      if (file.exists) file.delete();
    } catch {
      // An orphaned file is harmless; failing the delete is not.
    }
  }
}

export async function deleteAllScans(db: SQLiteDatabase): Promise<void> {
  await db.runAsync('DELETE FROM scans');
  try {
    const directory = new Directory(Paths.document, PHOTO_DIRECTORY);
    if (directory.exists) directory.delete();
  } catch {
    // Same reasoning as above.
  }
}

/** Scans taken since `since`, used for the monthly free-tier allowance. */
export async function countScansSince(db: SQLiteDatabase, since: number): Promise<number> {
  const row = await db.getFirstAsync<{ total: number }>(
    'SELECT COUNT(*) AS total FROM scans WHERE created_at >= ?',
    since,
  );
  return row?.total ?? 0;
}

/** Newest first, for the chart and the delta on the home card. */
export async function scoreSeries(
  db: SQLiteDatabase,
  since?: number,
): Promise<Array<{ createdAt: number; primeScore: number }>> {
  const rows = since
    ? await db.getAllAsync<{ created_at: number; prime_score: number }>(
        'SELECT created_at, prime_score FROM scans WHERE created_at >= ? ORDER BY created_at ASC',
        since,
      )
    : await db.getAllAsync<{ created_at: number; prime_score: number }>(
        'SELECT created_at, prime_score FROM scans ORDER BY created_at ASC',
      );
  return rows.map((row) => ({ createdAt: row.created_at, primeScore: row.prime_score }));
}
