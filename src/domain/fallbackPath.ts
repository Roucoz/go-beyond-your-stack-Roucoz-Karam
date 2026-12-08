import type { GeneratePathResult } from '../types.js';
import type { SkillGraph } from './skillGraph.js';

const LEAF_HOURS = 8;
const MID_HOURS = 12;
const ROOT_HOURS = 16;

function hoursFor(graph: SkillGraph, name: string): number {
  const skill = graph.get(name);
  if (!skill) return LEAF_HOURS;
  if (skill.parent_id == null) return ROOT_HOURS;
  return graph.children(name).length > 0 ? MID_HOURS : LEAF_HOURS;
}

function titleFor(name: string): string {
  return `Learn ${name}`;
}

function descriptionFor(graph: SkillGraph, name: string): string {
  const parent = graph.parent(name);
  return parent
    ? `Get hands-on with ${name} on top of ${parent.name}.`
    : `Build a solid foundation in ${name}.`;
}

function reasonFor(graph: SkillGraph, name: string): string {
  const parent = graph.parent(name);
  return parent
    ? `${name} builds on ${parent.name}, so it comes after it in the path.`
    : `${name} is a prerequisite for the skills that depend on it.`;
}

/**
 * Deterministic fallback used when the LLM agent is unavailable or returns
 * invalid output. It turns the missing skills into an ordered path purely
 * from the skill graph: prerequisites first, fixed time estimates per depth.
 */
export function generateGraphPath(graph: SkillGraph, missing: string[]): GeneratePathResult {
  const steps = missing.map((skill) => ({
    skill,
    title: titleFor(skill),
    description: descriptionFor(graph, skill),
    hours: hoursFor(graph, skill),
    reason: reasonFor(graph, skill),
  }));

  const totalHours = steps.reduce((sum, step) => sum + step.hours, 0);

  return {
    steps,
    totalHours,
    generatedBy: 'graph',
    skipped: [],
    notes: ['Generated from the skill graph without the LLM agent.'],
    warnings: [],
  };
}

export { hoursFor as hoursForSkill };
