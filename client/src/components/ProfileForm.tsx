import { useState } from 'react';
import type { CurrentSkill, GoalType, SkillItem } from '../types';
import { SkillPicker } from './SkillPicker';

export interface ProfileDraft {
  name: string;
  yearsOfExperience: number;
  currentSkills: CurrentSkill[];
  goalType: GoalType;
  goal: string;
  targetSkills: string[];
}

interface ProfileFormProps {
  skills: SkillItem[];
  initial?: ProfileDraft;
  submitting: boolean;
  onSubmit: (draft: ProfileDraft) => void;
}

const LEVELS = [1, 2, 3, 4, 5] as const;

export function ProfileForm({ skills, initial, submitting, onSubmit }: ProfileFormProps) {
  const [name, setName] = useState(initial?.name ?? '');
  const [years, setYears] = useState(initial?.yearsOfExperience ?? 0);
  const [goalType, setGoalType] = useState<GoalType>(initial?.goalType ?? 'role');
  const [goal, setGoal] = useState(initial?.goal ?? '');
  const [currentSkills, setCurrentSkills] = useState<CurrentSkill[]>(initial?.currentSkills ?? []);
  const [targetSkills, setTargetSkills] = useState<string[]>(initial?.targetSkills ?? []);

  const currentNames = currentSkills.map((skill) => skill.name);

  const handleCurrentChange = (next: string[]) => {
    setCurrentSkills(
      next.map((name) => ({
        name,
        level: currentSkills.find((skill) => skill.name === name)?.level ?? 3,
      })),
    );
  };

  const handleLevelChange = (name: string, level: CurrentSkill['level']) => {
    setCurrentSkills((prev) =>
      prev.map((skill) => (skill.name === name ? { ...skill, level } : skill)),
    );
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    onSubmit({ name, yearsOfExperience: years, currentSkills, goalType, goal, targetSkills });
  };

  return (
    <form className="card" onSubmit={submit}>
      <h2>1 · Skill profile</h2>

      <label className="field">
        <span>Name</span>
        <input value={name} onChange={(event) => setName(event.target.value)} required />
      </label>

      <label className="field">
        <span>Years of experience</span>
        <input
          type="number"
          min={0}
          max={60}
          value={years}
          onChange={(event) => setYears(Number(event.target.value))}
          required
        />
      </label>

      <div className="field">
        <span>Goal type</span>
        <div className="segmented">
          {(['role', 'project', 'stack'] as const).map((type) => (
            <button
              key={type}
              type="button"
              className={goalType === type ? 'segment active' : 'segment'}
              onClick={() => setGoalType(type)}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      <label className="field">
        <span>Goal</span>
        <textarea
          rows={2}
          value={goal}
          onChange={(event) => setGoal(event.target.value)}
          placeholder="e.g. Become a backend engineer who ships Python services"
          required
        />
      </label>

      <div className="field">
        <span>Current skills</span>
        <SkillPicker
          skills={skills}
          selected={currentNames}
          onChange={handleCurrentChange}
          placeholder="Add skills you already have…"
        />
        {currentSkills.length > 0 && (
          <div className="level-list">
            {currentSkills.map((skill) => (
              <div key={skill.name} className="level-row">
                <span>{skill.name}</span>
                <div className="level-buttons">
                  {LEVELS.map((level) => (
                    <button
                      key={level}
                      type="button"
                      className={skill.level === level ? 'level active' : 'level'}
                      onClick={() => handleLevelChange(skill.name, level)}
                      title={`Level ${level}`}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="field">
        <span>Skills for the goal (targets)</span>
        <SkillPicker
          skills={skills}
          selected={targetSkills}
          onChange={setTargetSkills}
          placeholder="Add the skills your goal needs…"
        />
      </div>

      <button type="submit" className="primary" disabled={submitting}>
        {submitting ? 'Saving…' : 'Save profile'}
      </button>
    </form>
  );
}
