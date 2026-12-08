import { readFileSync } from 'node:fs';
import type { Skill } from '../types.js';
import { config } from '../config.js';

interface SkillRecord {
  id: number;
  name: string;
  parent_id: number | null;
}

function isSkillRecord(value: unknown): value is SkillRecord {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === 'number' &&
    typeof record.name === 'string' &&
    (typeof record.parent_id === 'number' || record.parent_id === null)
  );
}

function loadSkillRecords(): SkillRecord[] {
  const raw = readFileSync(config.skillsPath, 'utf8');
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed) || !parsed.every(isSkillRecord)) {
    throw new Error(`Malformed skill graph at ${config.skillsPath}`);
  }
  return parsed;
}

/** The starter kit's skill taxonomy, loaded once and queried by name. */
export class SkillGraph {
  private readonly byId = new Map<number, Skill>();
  private readonly byName = new Map<string, Skill>();

  private constructor(skills: Skill[]) {
    for (const skill of skills) {
      this.byId.set(skill.id, skill);
      this.byName.set(skill.name, skill);
    }
  }

  static load(): SkillGraph {
    return new SkillGraph(loadSkillRecords());
  }

  all(): Skill[] {
    return [...this.byId.values()];
  }

  has(name: string): boolean {
    return this.byName.has(name);
  }

  get(name: string): Skill | undefined {
    return this.byName.get(name);
  }

  parent(name: string): Skill | undefined {
    const skill = this.byName.get(name);
    return skill?.parent_id == null ? undefined : this.byId.get(skill.parent_id);
  }

  children(name: string): Skill[] {
    const skill = this.byName.get(name);
    if (!skill) return [];
    return [...this.byId.values()].filter((candidate) => candidate.parent_id === skill.id);
  }

  /** Every ancestor of `name`, from immediate parent up to the root. */
  ancestors(name: string): string[] {
    const result: string[] = [];
    let current = this.byName.get(name);
    while (current && current.parent_id != null) {
      const parent = this.byId.get(current.parent_id);
      if (!parent) break;
      result.push(parent.name);
      current = parent;
    }
    return result;
  }

  /** Number of parents above `name` (0 for a root skill). */
  depth(name: string): number {
    return this.ancestors(name).length;
  }
}
