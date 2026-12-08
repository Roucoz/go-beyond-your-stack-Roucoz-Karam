import type { GapAnalysis, LearningPath, Profile, SkillItem, StepStatus } from './types';

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.error ?? `Request failed: ${response.status}`);
  }
  return response.json() as Promise<T>;
}

export function fetchSkills(): Promise<SkillItem[]> {
  return request<SkillItem[]>('/api/skills');
}

export function fetchProfiles(): Promise<Profile[]> {
  return request<Profile[]>('/api/profiles');
}

export function saveProfile(
  input: Omit<Profile, 'id' | 'createdAt' | 'updatedAt'>,
): Promise<Profile> {
  return request<Profile>('/api/profiles', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateProfile(
  id: number,
  input: Omit<Profile, 'id' | 'createdAt' | 'updatedAt'>,
): Promise<Profile> {
  return request<Profile>(`/api/profiles/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export function fetchGap(profileId: number): Promise<GapAnalysis> {
  return request<GapAnalysis>(`/api/profiles/${profileId}/gap`);
}

export function generatePath(profileId: number, missing: string[]): Promise<LearningPath> {
  return request<LearningPath>(`/api/profiles/${profileId}/paths`, {
    method: 'POST',
    body: JSON.stringify({ missing }),
  });
}

export function fetchPaths(profileId: number): Promise<LearningPath[]> {
  return request<LearningPath[]>(`/api/profiles/${profileId}/paths`);
}

export function setStepStatus(
  pathId: number,
  stepId: number,
  status: StepStatus,
): Promise<LearningPath> {
  return request<LearningPath>(`/api/paths/${pathId}/steps/${stepId}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}
