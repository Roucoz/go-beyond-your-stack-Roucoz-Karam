import { useCallback, useEffect, useState } from 'react';
import {
  fetchGap,
  fetchPaths,
  fetchProfiles,
  fetchSkills,
  generatePath,
  saveProfile,
  setStepStatus,
  updateProfile,
} from './api';
import { GapPanel } from './components/GapPanel';
import { PathView } from './components/PathView';
import { ProfileForm, type ProfileDraft } from './components/ProfileForm';
import type { GapAnalysis, LearningPath, Profile, SkillItem, StepStatus } from './types';

interface Health {
  status: string;
  llm: { configured: boolean; model: string; simulateFailure: boolean };
}

export default function App() {
  const [skills, setSkills] = useState<SkillItem[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [gap, setGap] = useState<GapAnalysis | null>(null);
  const [missing, setMissing] = useState<string[]>([]);
  const [path, setPath] = useState<LearningPath | null>(null);
  const [health, setHealth] = useState<Health | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const bootstrap = async () => {
      try {
        const [skillList, profiles, healthInfo] = await Promise.all([
          fetchSkills(),
          fetchProfiles(),
          fetch('/api/health').then((res) => res.json() as Promise<Health>),
        ]);
        if (cancelled) return;
        setSkills(skillList);
        setHealth(healthInfo);
        if (profiles.length > 0) {
          const latest = profiles[0]!;
          setProfile(latest);
          const [gapInfo, paths] = await Promise.all([fetchGap(latest.id), fetchPaths(latest.id)]);
          if (cancelled) return;
          setGap(gapInfo);
          setMissing(gapInfo.missing);
          if (paths.length > 0) setPath(paths[0]!);
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void bootstrap();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSave = useCallback(
    async (draft: ProfileDraft) => {
      setSaving(true);
      setError(null);
      try {
        const saved = profile ? await updateProfile(profile.id, draft) : await saveProfile(draft);
        setProfile(saved);
        const gapInfo = await fetchGap(saved.id);
        setGap(gapInfo);
        setMissing(gapInfo.missing);
        setPath(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setSaving(false);
      }
    },
    [profile],
  );

  const handleGenerate = useCallback(async () => {
    if (!profile) return;
    setGenerating(true);
    setError(null);
    try {
      const generated = await generatePath(profile.id, missing);
      setPath(generated);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setGenerating(false);
    }
  }, [profile, missing]);

  const handleStepStatus = useCallback(
    async (stepId: number, status: StepStatus) => {
      if (!path) return;
      setError(null);
      try {
        const updated = await setStepStatus(path.id, stepId, status);
        setPath(updated);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      }
    },
    [path],
  );

  if (loading) {
    return (
      <main className="layout">
        <p className="muted">Loading…</p>
      </main>
    );
  }

  return (
    <main className="layout">
      <header className="topbar">
        <h1>Learning path</h1>
        {health && (
          <span className={health.llm.configured ? 'badge badge-llm' : 'badge badge-graph'}>
            {health.llm.configured
              ? `agent ready · ${health.llm.model}`
              : health.llm.simulateFailure
                ? 'agent simulating failure'
                : 'no API key · graph fallback'}
          </span>
        )}
      </header>

      {error && (
        <p className="banner-error" role="alert">
          {error}
        </p>
      )}

      <ProfileForm
        skills={skills}
        initial={
          profile
            ? {
                name: profile.name,
                yearsOfExperience: profile.yearsOfExperience,
                currentSkills: profile.currentSkills,
                goalType: profile.goalType,
                goal: profile.goal,
                targetSkills: profile.targetSkills,
              }
            : undefined
        }
        submitting={saving}
        onSubmit={handleSave}
      />

      {profile && gap && (
        <GapPanel
          gap={gap}
          skills={skills}
          missing={missing}
          onMissingChange={setMissing}
          onGenerate={handleGenerate}
          generating={generating}
        />
      )}

      {path && (
        <PathView
          path={path}
          busy={generating}
          onStepStatus={handleStepStatus}
          onRegenerate={handleGenerate}
        />
      )}
    </main>
  );
}
