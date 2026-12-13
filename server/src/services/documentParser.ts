import fs from 'fs/promises';
import mammoth from 'mammoth';
import { PDFParse } from 'pdf-parse';
import { IExtractedProfile } from '../models/DocumentRecord';

const KEYWORD_DICTIONARY = [
  'TypeScript',
  'JavaScript',
  'React',
  'Node.js',
  'Express',
  'MongoDB',
  'Python',
  'SQL',
  'AWS',
  'Docker',
  'Kubernetes',
  'Tailwind',
  'Project Management',
  'Agile',
  'Leadership',
  'Data Analysis',
  'Machine Learning',
  'Product Strategy',
  'HR Analytics',
  'Communication',
];

export async function extractTextFromFile(
  filePath: string,
  extension: '.pdf' | '.docx' | '.txt'
): Promise<string> {
  if (extension === '.txt') {
    return (await fs.readFile(filePath, 'utf8')).trim();
  }

  if (extension === '.docx') {
    const result = await mammoth.extractRawText({ path: filePath });
    return (result.value || '').trim();
  }

  if (extension === '.pdf') {
    const buffer = await fs.readFile(filePath);
    const parser = new PDFParse({ data: buffer });
    try {
      const parsed = await parser.getText();
      return (parsed.text || '').trim();
    } finally {
      await parser.destroy().catch(() => undefined);
    }
  }

  throw new Error(`Unsupported file extension: ${extension}`);
}

/**
 * Deterministic contact & section extraction for Phase 3 document onboarding.
 * Semantic skill discovery via Gemini API is intentionally deferred to Phase 4.
 */
export function extractBasicProfileFromText(text: string): IExtractedProfile {
  const emailMatch = text.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
  const phoneMatch = text.match(/(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)?\d{3}[\s.-]?\d{4}/);

  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length >= 2 && line.length <= 80);

  // Heuristic: first clean line without '@' or 'http' that looks like a person's name
  const candidateNameLine = lines.find(
    (line) =>
      !line.includes('@') &&
      !line.toLowerCase().includes('http') &&
      !line.toLowerCase().includes('resume') &&
      !line.toLowerCase().includes('curriculum vitae') &&
      /^[A-Za-z][A-Za-z\s.'-]{1,60}$/.test(line)
  );

  const lowerText = text.toLowerCase();
  const detectedKeywords = KEYWORD_DICTIONARY.filter((kw) =>
    lowerText.includes(kw.toLowerCase())
  );

  const cleanedSummary = text.replace(/\s+/g, ' ').trim().slice(0, 320);

  return {
    fullName: candidateNameLine,
    email: emailMatch ? emailMatch[0].toLowerCase() : undefined,
    phone: phoneMatch ? phoneMatch[0].trim() : undefined,
    summary: cleanedSummary || undefined,
    detectedKeywords,
  };
}
