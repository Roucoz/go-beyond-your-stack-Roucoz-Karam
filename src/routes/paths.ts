import { Router } from 'express';
import { z } from 'zod';
import { generatePath } from '../agent/generatePath.js';
import { computeGaps, topologicalOrder } from '../domain/gap.js';
import { loadGraph } from '../graph.js';
import { asyncHandler, parseBody } from '../http.js';
import { createPath, getPath, getProfile, listPaths, setStepStatus } from '../store.js';
import { stepStatusSchema } from '../validation.js';

const generatePathSchema = z.object({
  missing: z.array(z.string().trim().min(1)).optional(),
});

export function pathsRouter(): Router {
  const router = Router();

  router.post(
    '/api/profiles/:id/paths',
    asyncHandler(async (req, res) => {
      const profile = getProfile(Number(req.params.id));
      if (!profile) {
        res.status(404).json({ error: 'Profile not found' });
        return;
      }

      const body = parseBody(generatePathSchema, req, res);
      if (!body) return;

      const graph = loadGraph();
      const gaps = computeGaps(
        graph,
        profile.currentSkills.map((skill) => skill.name),
        profile.targetSkills,
      );

      const requestedMissing = body.missing ?? gaps.missing;
      const knownMissing = requestedMissing.filter((name) => graph.has(name));
      const dropped = requestedMissing.filter((name) => !graph.has(name));
      const missing = topologicalOrder(graph, knownMissing);

      const effectiveGaps = {
        ...gaps,
        missing,
        unknownTargets: [...gaps.unknownTargets, ...dropped],
      };

      const result = await generatePath(profile, effectiveGaps, graph);
      const path = createPath(profile.id, profile.goal, result);
      res.status(201).json(path);
    }),
  );

  router.get(
    '/api/profiles/:id/paths',
    asyncHandler(async (req, res) => {
      if (!getProfile(Number(req.params.id))) {
        res.status(404).json({ error: 'Profile not found' });
        return;
      }
      res.json(listPaths(Number(req.params.id)));
    }),
  );

  router.get(
    '/api/paths/:id',
    asyncHandler(async (req, res) => {
      const path = getPath(Number(req.params.id));
      if (!path) {
        res.status(404).json({ error: 'Path not found' });
        return;
      }
      res.json(path);
    }),
  );

  router.patch(
    '/api/paths/:pathId/steps/:stepId',
    asyncHandler(async (req, res) => {
      const body = parseBody(stepStatusSchema, req, res);
      if (!body) return;
      const path = setStepStatus(Number(req.params.stepId), body.status);
      if (!path) {
        res.status(404).json({ error: 'Step not found' });
        return;
      }
      res.json(path);
    }),
  );

  return router;
}
