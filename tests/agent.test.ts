import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { generatePath, parseLlmJson } from '../src/agent/generatePath.js';
import { config } from '../src/config.js';
import { computeGaps } from '../src/domain/gap.js';
import { SkillGraph } from '../src/domain/skillGraph.js';
import type { Profile } from '../src/types.js';

const graph = SkillGraph.load();

const profile: Profile = {
  id: 1,
  name: 'Ada',
  yearsOfExperience: 4,
  currentSkills: [
    { name: 'JavaScript', level: 4 },
    { name: 'Git', level: 4 },
  ],
  goalType: 'role',
  goal: 'Become a Python backend engineer',
  targetSkills: ['Python', 'FastAPI'],
  createdAt: '',
  updatedAt: '',
};

const gap = computeGaps(
  graph,
  profile.currentSkills.map((skill) => skill.name),
  profile.targetSkills,
);

function completionResponse(content: string): Response {
  return new Response(JSON.stringify({ choices: [{ message: { content } }] }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

beforeEach(() => {
  config.llm.apiKey = 'test-key';
  config.llm.simulateFailure = false;
  config.llm.maxRetries = 2;
  config.llm.baseUrl = 'https://example.test/v1';
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('generatePath with the LLM', () => {
  it('builds an ordered path from a valid completion, filtering unknown skills', async () => {
    const llmJson = JSON.stringify({
      steps: [
        { skill: 'FastAPI', title: 'FastAPI', description: 'Build APIs', hours: 6, reason: 'Fast' },
        { skill: 'Python', title: 'Python', description: 'Language', hours: 16, reason: 'Base' },
        { skill: 'Rust', title: 'Rust', description: 'Nope', hours: 40, reason: 'Nope' },
      ],
      skipped: [],
      notes: ['Your JavaScript background makes Python basics faster.'],
    });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(completionResponse(llmJson)));

    const result = await generatePath(profile, gap, graph);

    expect(result.generatedBy).toBe('llm');
    expect(result.steps.map((step) => step.skill)).toEqual(['Python', 'FastAPI']);
    expect(result.totalHours).toBe(22);
    expect(result.warnings).toContain('Ignored unknown skill from the LLM: "Rust"');
    expect(result.notes).toContain('Your JavaScript background makes Python basics faster.');
  });

  it('re-orders steps that violate the graph order', async () => {
    const llmJson = JSON.stringify({
      steps: [
        { skill: 'FastAPI', title: 'FastAPI', description: 'x', hours: 6, reason: 'x' },
        { skill: 'Python', title: 'Python', description: 'x', hours: 16, reason: 'x' },
      ],
      skipped: [],
      notes: [],
    });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(completionResponse(llmJson)));

    const result = await generatePath(profile, gap, graph);
    expect(result.steps.map((step) => step.skill)).toEqual(['Python', 'FastAPI']);
  });
});

describe('generatePath fallback', () => {
  it('falls back to the graph when the completion is not valid JSON', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(completionResponse('not json at all')));

    const result = await generatePath(profile, gap, graph);

    expect(result.generatedBy).toBe('graph');
    expect(result.steps.map((step) => step.skill)).toEqual(['Python', 'FastAPI']);
    expect(result.notes[0]).toContain('LLM agent unavailable');
  });

  it('retries transient 5xx errors before falling back', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response('boom', { status: 500, statusText: 'Server Error' }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await generatePath(profile, gap, graph);

    expect(fetchMock).toHaveBeenCalledTimes(config.llm.maxRetries + 1);
    expect(result.generatedBy).toBe('graph');
  });

  it('falls back immediately when no API key is configured', async () => {
    config.llm.apiKey = undefined;
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const result = await generatePath(profile, gap, graph);

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.generatedBy).toBe('graph');
  });
});

describe('parseLlmJson', () => {
  it('accepts fenced JSON and rejects malformed payloads', () => {
    expect(
      parseLlmJson(
        '```json\n{"steps":[{"skill":"Python","title":"t","description":"d","hours":1,"reason":"r"}],"skipped":[],"notes":[]}\n```',
      ).steps[0]!.skill,
    ).toBe('Python');

    expect(() => parseLlmJson('{"steps":[]}')).toThrow();
    expect(() =>
      parseLlmJson(
        JSON.stringify({
          steps: [{ skill: 'Python', title: 't', description: 'd' }],
          skipped: [],
          notes: [],
        }),
      ),
    ).toThrow();
  });
});
