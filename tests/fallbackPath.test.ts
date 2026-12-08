import { describe, expect, it } from 'vitest';
import { generateGraphPath, hoursForSkill } from '../src/domain/fallbackPath.js';
import { SkillGraph } from '../src/domain/skillGraph.js';

const graph = SkillGraph.load();

describe('generateGraphPath', () => {
  it('produces one step per missing skill with a sensible total', () => {
    const result = generateGraphPath(graph, ['Python', 'FastAPI']);
    expect(result.generatedBy).toBe('graph');
    expect(result.steps.map((step) => step.skill)).toEqual(['Python', 'FastAPI']);
    expect(result.steps[0]!.hours).toBe(hoursForSkill(graph, 'Python'));
    expect(result.totalHours).toBe(result.steps.reduce((sum, step) => sum + step.hours, 0));
  });

  it('gives roots more hours than leaves', () => {
    const root = hoursForSkill(graph, 'Python');
    const leaf = hoursForSkill(graph, 'FastAPI');
    expect(root).toBeGreaterThan(leaf);
  });

  it('explains prerequisites in the reason text', () => {
    const result = generateGraphPath(graph, ['FastAPI']);
    expect(result.steps[0]!.reason).toContain('Python');
  });
});
