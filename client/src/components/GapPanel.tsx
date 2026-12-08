import { useMemo, useState } from 'react';
import type { GapAnalysis, SkillItem } from '../types';

interface GapPanelProps {
  gap: GapAnalysis;
  skills: SkillItem[];
  missing: string[];
  onMissingChange: (next: string[]) => void;
  onGenerate: () => void;
  generating: boolean;
}

export function GapPanel({
  gap,
  skills,
  missing,
  onMissingChange,
  onGenerate,
  generating,
}: GapPanelProps) {
  const [query, setQuery] = useState('');

  const addable = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pool = skills.filter((skill) => !missing.includes(skill.name));
    if (!q) return pool.slice(0, 30);
    return pool.filter((skill) => skill.name.toLowerCase().includes(q)).slice(0, 30);
  }, [skills, missing, query]);

  const remove = (name: string) => onMissingChange(missing.filter((item) => item !== name));
  const add = (name: string) => onMissingChange([...missing, name]);

  return (
    <section className="card">
      <h2>2 · Gap analysis</h2>
      <p className="muted">
        {gap.missing.length} missing skill{gap.missing.length === 1 ? '' : 's'} from the skill graph
        (targets plus their prerequisites, minus what you already know).
      </p>

      {gap.alreadyKnown.length > 0 && (
        <div className="gap-block">
          <h3>Already covered</h3>
          <div className="chips">
            {gap.alreadyKnown.map((name) => (
              <span key={name} className="chip chip-known">
                ✓ {name}
              </span>
            ))}
          </div>
        </div>
      )}

      {gap.unknownTargets.length > 0 && (
        <p className="warning">Not in the graph, ignored: {gap.unknownTargets.join(', ')}</p>
      )}

      <div className="gap-block">
        <h3>To learn</h3>
        {missing.length === 0 ? (
          <p className="muted">
            Nothing missing — you already cover your goal. Add more targets above.
          </p>
        ) : (
          <div className="chips">
            {missing.map((name) => (
              <span key={name} className="chip">
                {name}
                <button
                  type="button"
                  className="chip-x"
                  onClick={() => remove(name)}
                  aria-label={`Remove ${name}`}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="gap-block">
        <h3>Add or remove skills</h3>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search the graph to add a skill…"
          className="search-input"
        />
        <ul className="skill-options">
          {addable.map((skill) => (
            <li key={skill.id}>
              <button type="button" className="skill-option" onClick={() => add(skill.name)}>
                <span className="skill-name">{skill.name}</span>
                {skill.parent && <span className="skill-parent">{skill.parent}</span>}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <button
        className="primary"
        onClick={onGenerate}
        disabled={generating || missing.length === 0}
      >
        {generating ? 'Generating…' : 'Generate learning path'}
      </button>
    </section>
  );
}
