import { db } from './db.js';
import type {
  GeneratePathResult,
  LearningPath,
  PathProgress,
  PathStep,
  Profile,
  ProfileInput,
  StepStatus,
} from './types.js';

function parseJsonArray<T>(raw: string): T[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

interface ProfileRow {
  id: number;
  name: string;
  years_of_experience: number;
  current_skills: string;
  goal_type: Profile['goalType'];
  goal: string;
  target_skills: string;
  created_at: string;
  updated_at: string;
}

function toProfile(row: ProfileRow): Profile {
  return {
    id: row.id,
    name: row.name,
    yearsOfExperience: row.years_of_experience,
    currentSkills: parseJsonArray<Profile['currentSkills'][number]>(row.current_skills),
    goalType: row.goal_type,
    goal: row.goal,
    targetSkills: parseJsonArray<string>(row.target_skills),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function createProfile(input: ProfileInput): Profile {
  const info = db
    .prepare(
      `INSERT INTO profiles (name, years_of_experience, current_skills, goal_type, goal, target_skills)
       VALUES (@name, @years, @current, @goalType, @goal, @targets)`,
    )
    .run({
      name: input.name,
      years: input.yearsOfExperience,
      current: JSON.stringify(input.currentSkills),
      goalType: input.goalType,
      goal: input.goal,
      targets: JSON.stringify(input.targetSkills),
    });
  return getProfile(Number(info.lastInsertRowid))!;
}

export function getProfile(id: number): Profile | undefined {
  const row = db.prepare('SELECT * FROM profiles WHERE id = ?').get(id) as ProfileRow | undefined;
  return row ? toProfile(row) : undefined;
}

export function listProfiles(): Profile[] {
  const rows = db.prepare('SELECT * FROM profiles ORDER BY updated_at DESC').all() as ProfileRow[];
  return rows.map(toProfile);
}

export function updateProfile(id: number, input: ProfileInput): Profile | undefined {
  const result = db
    .prepare(
      `UPDATE profiles SET
         name = @name,
         years_of_experience = @years,
         current_skills = @current,
         goal_type = @goalType,
         goal = @goal,
         target_skills = @targets,
         updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE id = @id`,
    )
    .run({
      id,
      name: input.name,
      years: input.yearsOfExperience,
      current: JSON.stringify(input.currentSkills),
      goalType: input.goalType,
      goal: input.goal,
      targets: JSON.stringify(input.targetSkills),
    });
  return result.changes > 0 ? getProfile(id) : undefined;
}

interface StepRow {
  id: number;
  path_id: number;
  position: number;
  skill: string;
  title: string;
  description: string;
  hours: number;
  reason: string;
  status: StepStatus;
  completed_at: string | null;
}

interface PathRow {
  id: number;
  profile_id: number;
  goal: string;
  total_hours: number;
  generated_by: 'llm' | 'graph';
  skipped: string;
  notes: string;
  warnings: string;
  created_at: string;
}

function progressOf(steps: PathStep[]): PathProgress {
  const done = steps.filter((step) => step.status === 'done').length;
  const inProgress = steps.filter((step) => step.status === 'in_progress').length;
  const next = steps.find((step) => step.status !== 'done') ?? null;
  return {
    total: steps.length,
    done,
    inProgress,
    percent: steps.length === 0 ? 0 : Math.round((done / steps.length) * 100),
    next,
  };
}

function toPath(row: PathRow, steps: StepRow[]): LearningPath {
  const pathSteps: PathStep[] = steps.map((step) => ({
    id: step.id,
    position: step.position,
    skill: step.skill,
    title: step.title,
    description: step.description,
    hours: step.hours,
    reason: step.reason,
    status: step.status,
  }));
  return {
    id: row.id,
    profileId: row.profile_id,
    goal: row.goal,
    totalHours: row.total_hours,
    generatedBy: row.generated_by,
    skipped: parseJsonArray<string>(row.skipped),
    notes: parseJsonArray<string>(row.notes),
    warnings: parseJsonArray<string>(row.warnings),
    steps: pathSteps,
    progress: progressOf(pathSteps),
    createdAt: row.created_at,
  };
}

function stepsForPath(pathId: number): StepRow[] {
  return db
    .prepare('SELECT * FROM steps WHERE path_id = ? ORDER BY position')
    .all(pathId) as StepRow[];
}

export function getPath(pathId: number): LearningPath | undefined {
  const row = db.prepare('SELECT * FROM paths WHERE id = ?').get(pathId) as PathRow | undefined;
  if (!row) return undefined;
  return toPath(row, stepsForPath(row.id));
}

export function listPaths(profileId: number): LearningPath[] {
  const rows = db
    .prepare('SELECT * FROM paths WHERE profile_id = ? ORDER BY id DESC')
    .all(profileId) as PathRow[];
  return rows.map((row) => toPath(row, stepsForPath(row.id)));
}

export function latestPath(profileId: number): LearningPath | undefined {
  return listPaths(profileId)[0];
}

const insertStep = db.prepare(
  `INSERT INTO steps (path_id, position, skill, title, description, hours, reason, status)
   VALUES (@pathId, @position, @skill, @title, @description, @hours, @reason, @status)`,
);

/**
 * Persist a generated path. Steps for skills the profile already completed in
 * a previous path start as done, so progress survives a regenerated path.
 */
export function createPath(
  profileId: number,
  goal: string,
  result: GeneratePathResult,
): LearningPath {
  const info = db
    .prepare(
      `INSERT INTO paths (profile_id, goal, total_hours, generated_by, skipped, notes, warnings)
       VALUES (@profileId, @goal, @totalHours, @generatedBy, @skipped, @notes, @warnings)`,
    )
    .run({
      profileId,
      goal,
      totalHours: result.totalHours,
      generatedBy: result.generatedBy,
      skipped: JSON.stringify(result.skipped),
      notes: JSON.stringify(result.notes),
      warnings: JSON.stringify(result.warnings),
    });
  const pathId = Number(info.lastInsertRowid);

  const doneSkills = previouslyDoneSkills(profileId, pathId);

  const insertMany = db.transaction(() => {
    result.steps.forEach((step, index) => {
      insertStep.run({
        pathId,
        position: index,
        skill: step.skill,
        title: step.title,
        description: step.description,
        hours: step.hours,
        reason: step.reason,
        status: doneSkills.has(step.skill) ? 'done' : 'pending',
      });
    });
  });
  insertMany();

  const created = getPath(pathId);
  if (!created) throw new Error('Failed to read back the created path');
  return created;
}

function previouslyDoneSkills(profileId: number, excludingPathId: number): Set<string> {
  const rows = db
    .prepare(
      `SELECT DISTINCT s.skill FROM steps s
       JOIN paths p ON p.id = s.path_id
       WHERE p.profile_id = ? AND p.id != ? AND s.status = 'done'`,
    )
    .all(profileId, excludingPathId) as { skill: string }[];
  return new Set(rows.map((row) => row.skill));
}

export function setStepStatus(stepId: number, status: StepStatus): LearningPath | undefined {
  const step = db.prepare('SELECT * FROM steps WHERE id = ?').get(stepId) as StepRow | undefined;
  if (!step) return undefined;

  db.prepare(
    `UPDATE steps SET
       status = @status,
       completed_at = CASE WHEN @status = 'done' THEN strftime('%Y-%m-%dT%H:%M:%fZ', 'now') ELSE NULL END
     WHERE id = @id`,
  ).run({ id: stepId, status });

  return getPath(step.path_id);
}
