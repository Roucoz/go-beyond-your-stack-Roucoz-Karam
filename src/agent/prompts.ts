import type { ChatMessage } from './llm.js';
import type { GapAnalysis, Profile } from '../types.js';
import type { SkillGraph } from '../domain/skillGraph.js';

const SYSTEM_PROMPT = `You are a senior engineering mentor. You turn a developer's current skills and a goal into a concrete learning path.

Rules:
- Only use the candidate skills listed. Never invent new skills.
- Order the steps so prerequisites come before the skills that depend on them (parents before children).
- Give every step a realistic number of hours. Keep the total honest: a full role change takes more hours than adding one library.
- Explain, in "reason", WHY this step is in the path (what it unlocks or why it matters for the goal).
- Use "skipped" for candidate skills the user can skip or compress because their existing stack transfers. Say which existing skill justifies the skip in "notes".
- Return only a JSON object matching this shape, with no markdown fences and no extra prose:
{"steps":[{"skill":"...","title":"...","description":"...","hours":number,"reason":"..."}],"skipped":["..."],"notes":["..."]}`;

function relationLines(graph: SkillGraph, skillNames: string[]): string[] {
  return skillNames.map((name) => {
    const parent = graph.parent(name);
    return parent
      ? `- ${name} (requires ${parent.name})`
      : `- ${name} (no prerequisite in the graph)`;
  });
}

export function buildPathPrompt(
  profile: Profile,
  gap: GapAnalysis,
  graph: SkillGraph,
): ChatMessage[] {
  const current = profile.currentSkills
    .map((skill) => `- ${skill.name} (level ${skill.level}/5)`)
    .join('\n');

  const candidates = relationLines(graph, gap.missing);

  const user = `A developer wants to reach this goal:
"${profile.goal}" (goal type: ${profile.goalType})

Years of experience: ${profile.yearsOfExperience}

Current skills:
${current || '(none listed)'}

Candidate skills to learn (from the skill graph):
${candidates}

Build the learning path now. Order by prerequisites, set hours, explain each step's reason, and list skips where their existing stack transfers.`;

  return [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: user },
  ];
}
