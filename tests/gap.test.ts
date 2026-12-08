import { describe, expect, it } from 'vitest';
import { computeGaps, topologicalOrder } from '../src/domain/gap.js';
import { SkillGraph } from '../src/domain/skillGraph.js';

const graph = SkillGraph.load();

describe('computeGaps', () => {
  it('adds ancestors of target skills to the required set', () => {
    const gaps = computeGaps(graph, [], ['Next.js']);
    expect(gaps.missing).toEqual(['JavaScript', 'Node.js', 'Next.js']);
  });

  it('excludes skills the user already lists', () => {
    const gaps = computeGaps(graph, ['JavaScript', 'Git'], ['Next.js']);
    expect(gaps.missing).toEqual(['Node.js', 'Next.js']);
    expect(gaps.alreadyKnown).toEqual(['JavaScript']);
  });

  it('keeps de-duplicated targets and reports unknown names', () => {
    const gaps = computeGaps(graph, [], ['FastAPI', 'FastAPI', 'NotARealSkill']);
    expect(gaps.targets).toEqual(['FastAPI', 'NotARealSkill']);
    expect(gaps.unknownTargets).toEqual(['NotARealSkill']);
    expect(gaps.missing).toContain('Python');
    expect(gaps.missing).toContain('FastAPI');
  });

  it('orders missing skills with prerequisites first', () => {
    const gaps = computeGaps(graph, [], ['Next.js', 'FastAPI', 'PostgreSQL']);
    const positions = new Map(gaps.missing.map((name, index) => [name, index]));
    expect(positions.get('JavaScript')!).toBeLessThan(positions.get('Next.js')!);
    expect(positions.get('Python')!).toBeLessThan(positions.get('FastAPI')!);
    expect(positions.get('SQL')!).toBeLessThan(positions.get('PostgreSQL')!);
  });
});

describe('topologicalOrder', () => {
  it('is stable and respects ancestor order', () => {
    const order = topologicalOrder(graph, ['Next.js', 'React.js', 'Node.js', 'JavaScript']);
    expect(order.indexOf('JavaScript')).toBeLessThan(order.indexOf('React.js'));
    expect(order.indexOf('JavaScript')).toBeLessThan(order.indexOf('Node.js'));
    expect(order.indexOf('Node.js')).toBeLessThan(order.indexOf('Next.js'));
  });
});
