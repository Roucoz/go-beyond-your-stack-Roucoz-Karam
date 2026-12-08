import { useMemo, useState } from 'react';
import type { SkillItem } from '../types';

interface SkillPickerProps {
  skills: SkillItem[];
  selected: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
}

export function SkillPicker({ skills, selected, onChange, placeholder }: SkillPickerProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const available = skills.filter((skill) => !selected.includes(skill.name));
    if (!q) return available.slice(0, 40);
    return available.filter((skill) => skill.name.toLowerCase().includes(q)).slice(0, 40);
  }, [skills, selected, query]);

  const toggle = (name: string) => {
    onChange(
      selected.includes(name) ? selected.filter((item) => item !== name) : [...selected, name],
    );
  };

  return (
    <div className="skill-picker">
      {selected.length > 0 && (
        <div className="chips">
          {selected.map((name) => (
            <span key={name} className="chip">
              {name}
              <button
                type="button"
                className="chip-x"
                onClick={() => toggle(name)}
                aria-label={`Remove ${name}`}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={placeholder ?? 'Search skills…'}
        className="search-input"
      />
      <ul className="skill-options">
        {filtered.map((skill) => (
          <li key={skill.id}>
            <button type="button" className="skill-option" onClick={() => toggle(skill.name)}>
              <span className="skill-name">{skill.name}</span>
              {skill.parent && <span className="skill-parent">{skill.parent}</span>}
            </button>
          </li>
        ))}
        {filtered.length === 0 && <li className="muted">No matching skills</li>}
      </ul>
    </div>
  );
}
