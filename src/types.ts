/** A node in the skill graph. The graph is a forest: `parent_id` points at a
 * more general skill, so a learning path must teach parents before children. */
export interface Skill {
  id: number;
  name: string;
  parent_id: number | null;
}

/** Self-assessed proficiency, 1 (aware) to 5 (expert). */
export type Level = 1 | 2 | 3 | 4 | 5;

export interface CurrentSkill {
  name: string;
  level: Level;
}

export type GoalType = 'role' | 'project' | 'stack';

export interface ProfileInput {
  name: string;
  yearsOfExperience: number;
  currentSkills: CurrentSkill[];
  goalType: GoalType;
  /** Free-text goal: a role, a project, or a stack to learn. */
  goal: string;
  /** Skills picked from the graph that represent the goal. */
  targetSkills: string[];
}

export interface Profile extends ProfileInput {
  id: number;
  createdAt: string;
  updatedAt: string;
}

export interface GapAnalysis {
  /** Target skills exactly as requested. */
  targets: string[];
  /** Targets plus every ancestor the graph says they depend on. */
  required: string[];
  current: string[];
  /** Required skills the user does not list, in topological order. */
  missing: string[];
  /** Required skills the user already lists. */
  alreadyKnown: string[];
  /** Target names that are not in the skill graph. */
  unknownTargets: string[];
}

export type StepStatus = 'pending' | 'in_progress' | 'done';

export interface PathStep {
  id: number;
  position: number;
  skill: string;
  title: string;
  description: string;
  hours: number;
  reason: string;
  status: StepStatus;
}

export interface PathProgress {
  total: number;
  done: number;
  inProgress: number;
  percent: number;
  /** The first step that is not done, if any. */
  next: PathStep | null;
}

export interface LearningPath {
  id: number;
  profileId: number;
  goal: string;
  totalHours: number;
  generatedBy: 'llm' | 'graph';
  /** Skills the agent suggested skipping. */
  skipped: string[];
  /** Tailoring notes from the agent. */
  notes: string[];
  /** Non-fatal warnings, e.g. unknown skills that were ignored. */
  warnings: string[];
  steps: PathStep[];
  progress: PathProgress;
  createdAt: string;
}

export interface GeneratePathResult {
  steps: {
    skill: string;
    title: string;
    description: string;
    hours: number;
    reason: string;
  }[];
  totalHours: number;
  generatedBy: 'llm' | 'graph';
  skipped: string[];
  notes: string[];
  warnings: string[];
}
