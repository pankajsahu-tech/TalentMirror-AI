import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env';
import { SkillEmbeddingCache } from '../models/SkillEmbeddingCache';

const CANONICAL_SKILLS = [
  'TypeScript',
  'JavaScript',
  'React',
  'Node.js',
  'Python',
  'SQL',
  'MongoDB',
  'Cloud Architecture',
  'System Design',
  'DevOps & CI/CD',
  'Data Analysis',
  'Machine Learning',
  'Project Management',
  'Agile Delivery',
  'Product Strategy',
  'Cross-Functional Leadership',
  'Stakeholder Management',
  'Technical Writing',
  'Conflict Resolution',
  'Security & Compliance',
  'UX Research',
];

const memoryVectorCache = new Map<string, number[]>();

export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length === 0 || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

async function getOrCreateEmbedding(
  skillName: string,
  aiClient: GoogleGenAI
): Promise<number[] | null> {
  const key = skillName.trim().toLowerCase();
  const memHit = memoryVectorCache.get(key);
  if (memHit) return memHit;

  const dbHit = await SkillEmbeddingCache.findOne({ skillKey: key });
  if (dbHit && dbHit.vector.length > 0) {
    memoryVectorCache.set(key, dbHit.vector);
    return dbHit.vector;
  }

  try {
    const response = await aiClient.models.embedContent({
      model: env.geminiEmbeddingModel,
      contents: skillName,
    });

    const values = response.embeddings?.[0]?.values;
    if (!values || values.length === 0) return null;

    memoryVectorCache.set(key, values);
    await SkillEmbeddingCache.findOneAndUpdate(
      { skillKey: key },
      {
        skillKey: key,
        embeddingModel: env.geminiEmbeddingModel,
        vector: values,
      },
      { upsert: true, new: true }
    );
    return values;
  } catch {
    return null;
  }
}

export async function normalizeSkillSemantically(
  skillName: string,
  aiClient: GoogleGenAI
): Promise<{ canonicalSkill?: string; similarityScore?: number }> {
  const exact = CANONICAL_SKILLS.find(
    (c) => c.toLowerCase() === skillName.trim().toLowerCase()
  );
  if (exact) {
    return { canonicalSkill: exact, similarityScore: 1 };
  }

  const targetVec = await getOrCreateEmbedding(skillName, aiClient);
  if (!targetVec) return {};

  let bestSkill: string | undefined;
  let bestScore = 0;

  for (const canonical of CANONICAL_SKILLS) {
    const canonVec = await getOrCreateEmbedding(canonical, aiClient);
    if (!canonVec) continue;
    const score = cosineSimilarity(targetVec, canonVec);
    if (score > bestScore) {
      bestScore = score;
      bestSkill = canonical;
    }
  }

  if (bestSkill && bestScore >= 0.78) {
    return {
      canonicalSkill: bestSkill,
      similarityScore: Number(bestScore.toFixed(3)),
    };
  }

  return {};
}
