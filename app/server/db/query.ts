import { getDb } from '../env';

/**
 * Small helpers over D1 so repositories stay short and typed.
 * Repositories are the only place that should contain SQL.
 */
export async function queryAll<T>(sql: string, ...params: unknown[]): Promise<T[]> {
  const { results } = await getDb().prepare(sql).bind(...params).all<T>();
  return results ?? [];
}

export async function queryFirst<T>(sql: string, ...params: unknown[]): Promise<T | null> {
  return (await getDb().prepare(sql).bind(...params).first<T>()) ?? null;
}

export async function execute(sql: string, ...params: unknown[]) {
  return getDb().prepare(sql).bind(...params).run();
}

/** Runs several statements atomically. */
export async function batch(statements: Array<{ sql: string; params?: unknown[] }>) {
  const db = getDb();
  return db.batch(statements.map((s) => db.prepare(s.sql).bind(...(s.params ?? []))));
}

export function nowIso(): string {
  return new Date().toISOString();
}
