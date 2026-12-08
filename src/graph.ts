import { SkillGraph } from './domain/skillGraph.js';

let instance: SkillGraph | undefined;

/** Shared, lazily loaded skill graph used across routes and the agent. */
export function loadGraph(): SkillGraph {
  instance ??= SkillGraph.load();
  return instance;
}
