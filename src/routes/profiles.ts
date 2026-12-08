import { Router } from 'express';
import { computeGaps } from '../domain/gap.js';
import { loadGraph } from '../graph.js';
import { asyncHandler, parseBody } from '../http.js';
import { createProfile, getProfile, listProfiles, updateProfile } from '../store.js';
import type { ProfileInput } from '../types.js';
import { profileInputSchema } from '../validation.js';

export function profilesRouter(): Router {
  const router = Router();

  router.get(
    '/api/profiles',
    asyncHandler(async (_req, res) => {
      res.json(listProfiles());
    }),
  );

  router.post(
    '/api/profiles',
    asyncHandler(async (req, res) => {
      const input = parseBody<ProfileInput>(profileInputSchema, req, res);
      if (!input) return;
      res.status(201).json(createProfile(input));
    }),
  );

  router.get(
    '/api/profiles/:id',
    asyncHandler(async (req, res) => {
      const profile = getProfile(Number(req.params.id));
      if (!profile) {
        res.status(404).json({ error: 'Profile not found' });
        return;
      }
      res.json(profile);
    }),
  );

  router.put(
    '/api/profiles/:id',
    asyncHandler(async (req, res) => {
      const input = parseBody<ProfileInput>(profileInputSchema, req, res);
      if (!input) return;
      const profile = updateProfile(Number(req.params.id), input);
      if (!profile) {
        res.status(404).json({ error: 'Profile not found' });
        return;
      }
      res.json(profile);
    }),
  );

  router.get(
    '/api/profiles/:id/gap',
    asyncHandler(async (req, res) => {
      const profile = getProfile(Number(req.params.id));
      if (!profile) {
        res.status(404).json({ error: 'Profile not found' });
        return;
      }
      const graph = loadGraph();
      const gaps = computeGaps(
        graph,
        profile.currentSkills.map((skill) => skill.name),
        profile.targetSkills,
      );
      res.json(gaps);
    }),
  );

  return router;
}
