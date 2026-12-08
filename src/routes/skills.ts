import { Router } from 'express';
import { loadGraph } from '../graph.js';

export function skillsRouter(): Router {
  const router = Router();

  router.get('/api/skills', (_req, res) => {
    const graph = loadGraph();
    const skills = graph
      .all()
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((skill) => ({
        id: skill.id,
        name: skill.name,
        parent: graph.parent(skill.name)?.name ?? null,
      }));
    res.json(skills);
  });

  return router;
}
