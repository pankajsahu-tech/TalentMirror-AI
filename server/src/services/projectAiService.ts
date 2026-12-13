import { Type } from '@google/genai';
import { env } from '../config/env';
import { IProject } from '../models/Project';
import { createGeminiClient, GeminiServiceError } from './geminiDiscoveryService';
import { CandidateMatchResult } from './matchingEngineService';

export interface ParsedProjectBrief {
  title: string;
  description: string;
  targetDepartment?: string;
  requiredSkills: Array<{
    name: string;
    priority: 'must_have' | 'nice_to_have';
    minYears?: number;
  }>;
  minExperienceYears: number;
  duration: string;
  teamSize: number;
  availabilityExpectation: 'full_time' | 'part_time' | 'flexible';
  leadershipRequired: boolean;
  leadershipDetails?: string;
}

export interface ValidatedSearchCriteria {
  skills: string[];
  minExperienceYears?: number;
  availability?: 'available' | 'partially_available';
  department?: string;
}

export async function parseProjectBriefWithGemini(
  briefText: string
): Promise<ParsedProjectBrief> {
  const aiClient = createGeminiClient();
  const prompt = `
Extract structured project requirements from the project brief below.
Return only facts stated or directly implied in the brief.

PROJECT BRIEF:
${briefText.slice(0, 12000)}
`.trim();

  try {
    const response = await aiClient.models.generateContent({
      model: env.geminiModel,
      contents: prompt,
      config: {
        temperature: 0.1,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            targetDepartment: { type: Type.STRING },
            requiredSkills: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  priority: { type: Type.STRING },
                  minYears: { type: Type.NUMBER },
                },
                required: ['name', 'priority'],
              },
            },
            minExperienceYears: { type: Type.NUMBER },
            duration: { type: Type.STRING },
            teamSize: { type: Type.NUMBER },
            availabilityExpectation: { type: Type.STRING },
            leadershipRequired: { type: Type.BOOLEAN },
            leadershipDetails: { type: Type.STRING },
          },
          required: [
            'title',
            'description',
            'requiredSkills',
            'minExperienceYears',
            'duration',
            'teamSize',
            'availabilityExpectation',
            'leadershipRequired',
          ],
        },
      },
    });

    if (!response.text) {
      throw new GeminiServiceError('Gemini returned an empty response.', 502);
    }
    const parsed = JSON.parse(response.text) as ParsedProjectBrief;
    return {
      title: parsed.title || 'Untitled Project',
      description: parsed.description || briefText.slice(0, 400),
      targetDepartment: parsed.targetDepartment || undefined,
      requiredSkills: Array.isArray(parsed.requiredSkills)
        ? parsed.requiredSkills.map((s) => ({
            name: String(s.name || '').trim(),
            priority: s.priority === 'nice_to_have' ? 'nice_to_have' : 'must_have',
            minYears: typeof s.minYears === 'number' ? s.minYears : undefined,
          }))
        : [],
      minExperienceYears: Math.max(0, Number(parsed.minExperienceYears) || 0),
      duration: parsed.duration || '3 months',
      teamSize: Math.max(1, Number(parsed.teamSize) || 1),
      availabilityExpectation: ['full_time', 'part_time', 'flexible'].includes(
        parsed.availabilityExpectation
      )
        ? parsed.availabilityExpectation
        : 'full_time',
      leadershipRequired: Boolean(parsed.leadershipRequired),
      leadershipDetails: parsed.leadershipDetails || undefined,
    };
  } catch (err: unknown) {
    if (err instanceof GeminiServiceError) throw err;
    throw new GeminiServiceError(
      err instanceof Error ? err.message : 'Failed to parse project brief',
      502
    );
  }
}

export async function explainMatchWithGemini(
  project: IProject,
  match: CandidateMatchResult
): Promise<string> {
  const aiClient = createGeminiClient();
  const prompt = `
Explain why ${match.fullName} (${match.currentTitle}, ${match.department}) received a deterministic match score of ${match.finalScore}/100 for project "${project.title}".

STRICT RULES:
1. Use ONLY the computed scores and verified evidence below.
2. Do NOT recalculate, alter, or invent scores.
3. Do NOT mention protected personal characteristics or cultural fit.

COMPUTED FORMULA:
${match.formulaBreakdown}

SUB-SCORES:
- Skill Match: ${match.subScores.skillScore}/100
- Experience Match: ${match.subScores.experienceScore}/100 (${match.estimatedExperienceYears} yrs vs ${project.minExperienceYears} yrs required)
- Availability: ${match.subScores.availabilityScore}/100 (status: ${match.availabilityStatus})
- Role Alignment: ${match.subScores.roleAlignmentScore}/100
- Leadership: ${match.subScores.leadershipScore}/100

VERIFIED MATCHED SKILLS:
${match.matchedSkills.map((m) => `- ${m.requiredSkill} via ${m.evidenceSource}${m.evidenceQuotation ? `: "${m.evidenceQuotation}"` : ''}`).join('\n') || 'None'}

MISSING SKILLS:
${match.missingSkills.join(', ') || 'None'}

Write a concise 3-4 sentence executive explanation for HR.
`.trim();

  try {
    const response = await aiClient.models.generateContent({
      model: env.geminiModel,
      contents: prompt,
      config: { temperature: 0.2 },
    });
    return response.text?.trim() || 'Explanation unavailable.';
  } catch (err: unknown) {
    if (err instanceof GeminiServiceError) throw err;
    throw new GeminiServiceError(
      err instanceof Error ? err.message : 'Failed to generate explanation',
      502
    );
  }
}

export async function parseNaturalLanguageSearchWithGemini(
  query: string
): Promise<ValidatedSearchCriteria> {
  const aiClient = createGeminiClient();
  const prompt = `
Convert this HR talent search query into structured search criteria.
Extract only skills, minimum years of experience (if stated), availability ('available' or 'partially_available' if stated), and department (if stated).

QUERY: "${query.slice(0, 500)}"
`.trim();

  try {
    const response = await aiClient.models.generateContent({
      model: env.geminiModel,
      contents: prompt,
      config: {
        temperature: 0,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            skills: { type: Type.ARRAY, items: { type: Type.STRING } },
            minExperienceYears: { type: Type.NUMBER },
            availability: { type: Type.STRING },
            department: { type: Type.STRING },
          },
          required: ['skills'],
        },
      },
    });

    if (!response.text) {
      throw new GeminiServiceError('Empty search criteria response', 502);
    }

    const parsed = JSON.parse(response.text) as ValidatedSearchCriteria;
    return {
      skills: Array.isArray(parsed.skills)
        ? parsed.skills.map((s) => String(s).trim()).filter(Boolean)
        : [],
      minExperienceYears:
        typeof parsed.minExperienceYears === 'number' && parsed.minExperienceYears > 0
          ? parsed.minExperienceYears
          : undefined,
      availability:
        parsed.availability === 'available' || parsed.availability === 'partially_available'
          ? parsed.availability
          : undefined,
      department:
        typeof parsed.department === 'string' && parsed.department.trim()
          ? parsed.department.trim()
          : undefined,
    };
  } catch (err: unknown) {
    if (err instanceof GeminiServiceError) throw err;
    throw new GeminiServiceError(
      err instanceof Error ? err.message : 'Natural language search failed',
      502
    );
  }
}
