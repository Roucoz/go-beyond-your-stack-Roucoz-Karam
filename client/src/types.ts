export type GoalType = 'role' | 'project' | 'stack';

export interface SkillItem {
  id: number;
  name: string;
  parent: string | null;
}

export interface CurrentSkill {
  name: string;
  level: 1 | 2 | 3 | 4 | 5;
}

export interface Profile {
  id: number;
  name: string;
  yearsOfExperience: number;
  currentSkills: CurrentSkill[];
  goalType: GoalType;
  goal: string;
  targetSkills: string[];
  createdAt: string;
  updatedAt: string;
}

export interface GapAnalysis {
  targets: string[];
  required: string[];
  current: string[];
  missing: string[];
  alreadyKnown: string[];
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
  next: PathStep | null;
}

export interface LearningPath {
  id: number;
  profileId: number;
  goal: string;
  totalHours: number;
  generatedBy: 'llm' | 'graph';
  skipped: string[];
  notes: string[];
  warnings: string[];
  steps: PathStep[];
  progress: PathProgress;
  createdAt: string;
}
