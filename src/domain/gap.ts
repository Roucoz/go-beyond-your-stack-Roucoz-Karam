import type { GapAnalysis } from '../types.js';
import type { SkillGraph } from './skillGraph.js';

/**
 * Order a set of skill names so that every skill appears after its
 * prerequisites (its ancestors in the graph). Ties break by name for a stable
 * output.
 */
export function topologicalOrder(graph: SkillGraph, skillNames: string[]): string[] {
  const wanted = new Set(skillNames);
  const included = new Set<string>();

  const visit = (name: string): void => {
    if (included.has(name) || !wanted.has(name)) return;
    for (const ancestor of graph.ancestors(name)) {
      if (wanted.has(ancestor)) visit(ancestor);
    }
    included.add(name);
  };

  for (const name of [...skillNames].sort((a, b) => a.localeCompare(b))) {
    visit(name);
  }
  return [...included];
}

/**
 * Compare a profile's current skills with the target skills for its goal.
 * The missing set is the target skills plus every ancestor the graph says they
 * depend on, minus what the user already lists.
 */
export function computeGaps(
  graph: SkillGraph,
  currentSkillNames: string[],
  targetSkillNames: string[],
): GapAnalysis {
  const targets = [...new Set(targetSkillNames)];
  const unknownTargets = targets.filter((name) => !graph.has(name));
  const knownTargets = targets.filter((name) => graph.has(name));

  const requiredSet = new Set<string>(knownTargets);
  for (const target of knownTargets) {
    for (const ancestor of graph.ancestors(target)) {
      requiredSet.add(ancestor);
    }
  }

  const current = new Set(currentSkillNames);
  const required = topologicalOrder(graph, [...requiredSet]);

  return {
    targets,
    required,
    current: [...current],
    missing: required.filter((name) => !current.has(name)),
    alreadyKnown: required.filter((name) => current.has(name)),
    unknownTargets,
  };
}
