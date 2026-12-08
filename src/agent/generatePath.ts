import type { GapAnalysis, GeneratePathResult, Profile } from '../types.js';
import type { SkillGraph } from '../domain/skillGraph.js';
import { generateGraphPath } from '../domain/fallbackPath.js';
import { topologicalOrder } from '../domain/gap.js';
import { completeChat, LlmInvalidResponseError } from './llm.js';
import { buildPathPrompt } from './prompts.js';
import { llmPathSchema, type LlmPath } from './schemas.js';

function stripCodeFences(text: string): string {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  return fenced ? fenced[1]!.trim() : text.trim();
}

/** Resolve a name the LLM produced back to the exact graph spelling. */
function canonicalName(graph: SkillGraph, name: string, candidates: string[]): string | undefined {
  const trimmed = name.trim();
  const found = candidates.find((candidate) => candidate.toLowerCase() === trimmed.toLowerCase());
  return found ?? graph.get(trimmed)?.name;
}

function parseLlmJson(raw: string): LlmPath {
  let parsed: unknown;
  try {
    parsed = JSON.parse(stripCodeFences(raw));
  } catch {
    throw new LlmInvalidResponseError('LLM returned text that is not valid JSON');
  }

  const result = llmPathSchema.safeParse(parsed);
  if (!result.success) {
    const issues = result.error.issues.map((issue) => issue.path.join('.') || 'root').join(', ');
    throw new LlmInvalidResponseError(`LLM JSON failed validation: ${issues}`);
  }
  return result.data;
}

/** Build the final result from a validated LLM path, fixing names and order. */
function assembleLlmResult(
  graph: SkillGraph,
  gap: GapAnalysis,
  llmPath: LlmPath,
): GeneratePathResult {
  const warnings: string[] = [];
  const seen = new Set<string>();
  const steps: GeneratePathResult['steps'] = [];

  for (const step of llmPath.steps) {
    const canonical = canonicalName(graph, step.skill, gap.missing);
    if (!canonical) {
      warnings.push(`Ignored unknown skill from the LLM: "${step.skill}"`);
      continue;
    }
    if (seen.has(canonical)) continue;
    seen.add(canonical);
    steps.push({ ...step, skill: canonical });
  }

  if (steps.length === 0) {
    throw new LlmInvalidResponseError('LLM path contained no valid skills from the graph');
  }

  const bySkill = new Map(steps.map((step) => [step.skill, step]));
  const ordered = topologicalOrder(graph, [...bySkill.keys()]);

  const missingNotCovered = gap.missing.filter((name) => !bySkill.has(name));
  if (missingNotCovered.length > 0) {
    warnings.push(
      `LLM omitted ${missingNotCovered.length} candidate skill(s); they were kept in the path.`,
    );
  }

  return {
    steps: ordered.map((skill) => bySkill.get(skill)!),
    totalHours: 0,
    generatedBy: 'llm',
    skipped: llmPath.skipped
      .map((name) => canonicalName(graph, name, gap.missing))
      .filter((name): name is string => Boolean(name)),
    notes: llmPath.notes,
    warnings,
  };
}

/**
 * Generate a learning path for a profile, preferring the LLM agent and
 * falling back to the skill graph when the agent fails or returns invalid
 * output. Missing skills the LLM silently drops are re-added via the graph
 * so the path always covers the full gap.
 */
export async function generatePath(
  profile: Profile,
  gap: GapAnalysis,
  graph: SkillGraph,
): Promise<GeneratePathResult> {
  try {
    const messages = buildPathPrompt(profile, gap, graph);
    const raw = await completeChat(messages);
    const llmPath = parseLlmJson(raw);

    const result = assembleLlmResult(graph, gap, llmPath);

    // Top up any skills the LLM dropped, ordered after the ones it kept.
    const covered = new Set(result.steps.map((step) => step.skill));
    const omitted = gap.missing.filter((name) => !covered.has(name));
    if (omitted.length > 0) {
      const fallback = generateGraphPath(graph, omitted);
      result.steps.push(...fallback.steps);
    }
    result.totalHours = result.steps.reduce((sum, step) => sum + step.hours, 0);
    return result;
  } catch (error) {
    const fallback = generateGraphPath(graph, gap.missing);
    const reason = error instanceof Error ? error.message : String(error);
    return {
      ...fallback,
      notes: [`LLM agent unavailable (${reason}).`, ...fallback.notes],
    };
  }
}

export { parseLlmJson };
