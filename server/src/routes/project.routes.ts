import { Router } from 'express';
import {
  createProject,
  explainCandidateMatch,
  getProjectMatches,
  getTeamRecommendation,
  listProjects,
  listProposedTeams,
  naturalLanguageTalentSearch,
  parseProjectBrief,
  saveProposedTeam,
  toggleShortlistCandidate,
  updateProjectWeights,
} from '../controllers/project.controller';
import { requireAuth, requireRole } from '../middleware/auth.middleware';

const router = Router();

router.use(requireAuth, requireRole('hr_admin'));

router.post('/parse-brief', parseProjectBrief);
router.post('/search', naturalLanguageTalentSearch);
router.get('/', listProjects);
router.post('/', createProject);
router.get('/:id/matches', getProjectMatches);
router.patch('/:id/weights', updateProjectWeights);
router.post('/:id/shortlist', toggleShortlistCandidate);
router.post('/:id/explain/:employeeId', explainCandidateMatch);
router.get('/:id/team-recommendation', getTeamRecommendation);
router.get('/:id/proposed-teams', listProposedTeams);
router.post('/:id/proposed-teams', saveProposedTeam);

export default router;
