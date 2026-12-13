import { GoogleGenAI, Type } from '@google/genai';
import { env } from '../config/env';
import { DiscoveredSkillCategory } from '../models/DiscoveredSkill';
import { IEmployee } from '../models/Employee';
import { SourceCorpusEntry } from './evidenceVerifier';

export interface RawGeminiSkillCandidate {
  skillName: string;
  category: DiscoveredSkillCategory;
  confidence: number;
  evidenceQuotation: string;
  sourceDocument: string;
  lastUsedDate?: string;
}

export class GeminiServiceError extends Error {
  statusCode: number;
  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
  }
}

const VALID_CATEGORIES = new Set<DiscoveredSkillCategory>([
  'technical',
  'soft',
  'transferable',
  'domain',
  'leadership',
  'project',
]);

export function createGeminiClient(): GoogleGenAI {
  if (!env.geminiConfigured || !env.geminiApiKey) {
    throw new GeminiServiceError(
      'GEMINI_API_KEY is not configured on the backend server.',
      503
    );
  }
  return new GoogleGenAI({ apiKey: env.geminiApiKey });
}

export async function extractHiddenSkillsWithGemini(
  employee: IEmployee,
  corpus: SourceCorpusEntry[],
  aiClient: GoogleGenAI
): Promise<RawGeminiSkillCandidate[]> {
  const declaredList = employee.declaredSkills.map((s) => s.name).join(', ') || 'None';
  const formattedSources = corpus
    .map((entry) => `=== SOURCE: ${entry.sourceDocument} ===\n${entry.text.slice(0, 12000)}`)
    .join('\n\n');

  const prompt = `
You are an enterprise Human Capital Intelligence extractor for TalentMirror AI.
Analyze the employee's profile and uploaded documents to discover skills—especially hidden, transferable, domain, leadership, and project capabilities not obvious from their job title alone.

Employee Official Title: ${employee.currentTitle}
Department: ${employee.department}
Already Declared Skills: ${declaredList}

STRICT RULES:
1. Extract skills across these categories: technical, soft, transferable, domain, leadership, project.
2. For EVERY skill, you MUST provide an "evidenceQuotation" copied WORD-FOR-WORD (verbatim) from the source text below. Do NOT paraphrase or invent quotes.
3. Set "sourceDocument" to the exact SOURCE name from the headers below.
4. "confidence" is extraction certainty (0.0 to 1.0) ONLY — never a proficiency or suitability score.
5. Do NOT compute employee suitability scores.
6. Return only skills directly supported by verbatim text in the sources below.

SOURCES:
${formattedSources}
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
            skills: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  skillName: { type: Type.STRING },
                  category: { type: Type.STRING },
                  confidence: { type: Type.NUMBER },
                  evidenceQuotation: { type: Type.STRING },
                  sourceDocument: { type: Type.STRING },
                  lastUsedDate: { type: Type.STRING },
                },
                required: [
                  'skillName',
                  'category',
                  'confidence',
                  'evidenceQuotation',
                  'sourceDocument',
                ],
              },
            },
          },
          required: ['skills'],
        },
      },
    });

    const rawText = response.text;
    if (!rawText) {
      throw new GeminiServiceError('Gemini returned an empty response.', 502);
    }

    let parsed: { skills?: unknown[] };
    try {
      parsed = JSON.parse(rawText) as { skills?: unknown[] };
    } catch {
      throw new GeminiServiceError('Gemini returned invalid JSON output.', 502);
    }

    if (!Array.isArray(parsed.skills)) {
      throw new GeminiServiceError('Gemini response missing "skills" array.', 502);
    }

    const candidates: RawGeminiSkillCandidate[] = [];
    for (const item of parsed.skills) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      const skillName = typeof obj.skillName === 'string' ? obj.skillName.trim() : '';
      const categoryRaw = typeof obj.category === 'string' ? obj.category.trim().toLowerCase() : '';
      const evidenceQuotation =
        typeof obj.evidenceQuotation === 'string' ? obj.evidenceQuotation.trim() : '';
      const sourceDocument =
        typeof obj.sourceDocument === 'string' ? obj.sourceDocument.trim() : '';
      const confidenceNum = typeof obj.confidence === 'number' ? obj.confidence : 0.5;
      const lastUsedDate =
        typeof obj.lastUsedDate === 'string' && obj.lastUsedDate.trim()
          ? obj.lastUsedDate.trim()
          : undefined;

      if (!skillName || !evidenceQuotation || !sourceDocument) continue;
      const category: DiscoveredSkillCategory = VALID_CATEGORIES.has(
        categoryRaw as DiscoveredSkillCategory
      )
        ? (categoryRaw as DiscoveredSkillCategory)
        : 'transferable';

      candidates.push({
        skillName,
        category,
        confidence: Math.max(0, Math.min(1, Number(confidenceNum.toFixed(2)))),
        evidenceQuotation,
        sourceDocument,
        lastUsedDate,
      });
    }

    return candidates;
  } catch (err: unknown) {
    if (err instanceof GeminiServiceError) throw err;
    const msg = err instanceof Error ? err.message : 'Gemini API request failed';
    if (msg.includes('429') || msg.toLowerCase().includes('rate') || msg.toLowerCase().includes('quota')) {
      throw new GeminiServiceError(
        'Gemini API rate limit reached. Please wait a moment and retry.',
        429
      );
    }
    throw new GeminiServiceError(`Gemini API error: ${msg}`, 502);
  }
}
