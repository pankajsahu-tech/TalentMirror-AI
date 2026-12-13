import { Type } from '@google/genai';
import { env } from '../config/env';
import { IPeerEndorsement } from '../models/PeerEndorsement';
import { createGeminiClient, GeminiServiceError } from './geminiDiscoveryService';

export interface FeedbackThemeSummary {
  recurringStrengthThemes: string[];
  constructiveGrowthThemes: string[];
  overallSummary: string;
}

export async function summarizePeerFeedbackWithGemini(
  recipientName: string,
  endorsements: IPeerEndorsement[]
): Promise<FeedbackThemeSummary> {
  if (endorsements.length === 0) {
    throw new GeminiServiceError('No approved peer feedback available to summarize.', 400);
  }

  const aiClient = createGeminiClient();
  const formattedFeedback = endorsements
    .map(
      (e, idx) =>
        `[${idx + 1}] Skill: ${e.skillName}\nContext: ${e.context}\nGrowth Suggestion: ${
          e.growthSuggestion || 'None provided'
        }`
    )
    .join('\n\n');

  const prompt = `
Summarize ONLY the actual submitted peer feedback below for ${recipientName} into recurring professional themes.
STRICT RULES:
1. Never invent, extrapolate, or fabricate feedback that was not explicitly submitted below.
2. Only synthesize recurring strengths and constructive growth themes grounded in the provided entries.
3. Do not assign numeric scores or suitability ratings.

SUBMITTED FEEDBACK (${endorsements.length} entries):
${formattedFeedback}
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
            recurringStrengthThemes: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            constructiveGrowthThemes: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            overallSummary: { type: Type.STRING },
          },
          required: [
            'recurringStrengthThemes',
            'constructiveGrowthThemes',
            'overallSummary',
          ],
        },
      },
    });

    if (!response.text) {
      throw new GeminiServiceError('Gemini returned an empty summary.', 502);
    }

    const parsed = JSON.parse(response.text) as FeedbackThemeSummary;
    return {
      recurringStrengthThemes: Array.isArray(parsed.recurringStrengthThemes)
        ? parsed.recurringStrengthThemes
        : [],
      constructiveGrowthThemes: Array.isArray(parsed.constructiveGrowthThemes)
        ? parsed.constructiveGrowthThemes
        : [],
      overallSummary: typeof parsed.overallSummary === 'string' ? parsed.overallSummary : '',
    };
  } catch (err: unknown) {
    if (err instanceof GeminiServiceError) throw err;
    const msg = err instanceof Error ? err.message : 'Gemini summary failed';
    if (msg.includes('429') || msg.toLowerCase().includes('rate') || msg.toLowerCase().includes('quota')) {
      throw new GeminiServiceError('Gemini rate limit reached. Please retry shortly.', 429);
    }
    throw new GeminiServiceError(`Gemini summarization error: ${msg}`, 502);
  }
}
