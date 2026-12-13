import { IDocumentRecord } from '../models/DocumentRecord';
import { IEmployee } from '../models/Employee';

export interface SourceCorpusEntry {
  sourceDocument: string;
  text: string;
}

export function normalizeForEvidenceMatch(input: string): string {
  return input
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function buildEmployeeSourceCorpus(
  employee: IEmployee,
  documents: IDocumentRecord[]
): SourceCorpusEntry[] {
  const entries: SourceCorpusEntry[] = [];

  const profileParts: string[] = [];
  if (employee.bio) profileParts.push(`Summary: ${employee.bio}`);
  if (employee.careerInterests.length > 0) {
    profileParts.push(`Career Interests: ${employee.careerInterests.join(', ')}`);
  }
  for (const exp of employee.experience) {
    profileParts.push(
      `Experience at ${exp.company} as ${exp.title} (${exp.startDate} to ${
        exp.current ? 'Present' : exp.endDate || 'N/A'
      }): ${exp.description || ''}`
    );
  }
  for (const edu of employee.education) {
    profileParts.push(
      `Education: ${edu.degree} in ${edu.fieldOfStudy || ''} from ${edu.institution} (${
        edu.graduationYear || ''
      })`
    );
  }
  for (const cert of employee.certifications) {
    profileParts.push(
      `Certification: ${cert.name} issued by ${cert.issuer} (${cert.issueDate || ''})`
    );
  }
  for (const proj of employee.projectHistory) {
    profileParts.push(
      `Project ${proj.name} (${proj.role}): ${proj.summary}. Technologies: ${proj.technologies.join(
        ', '
      )}`
    );
  }

  if (profileParts.length > 0) {
    entries.push({
      sourceDocument: 'Employee Profile',
      text: profileParts.join('\n'),
    });
  }

  for (const doc of documents) {
    if (doc.extractedText && doc.extractedText.trim().length > 0) {
      entries.push({
        sourceDocument: doc.originalName,
        text: doc.extractedText,
      });
    }
  }

  return entries;
}

/**
 * Verifies that the AI-provided evidence quotation exists verbatim (whitespace/case-normalized)
 * inside the employee's actual source documents or profile entries.
 */
export function verifyEvidenceAgainstCorpus(
  evidenceQuotation: string,
  corpus: SourceCorpusEntry[]
): { valid: boolean; matchedSource?: string } {
  const normalizedQuote = normalizeForEvidenceMatch(evidenceQuotation);
  if (normalizedQuote.length < 6) {
    return { valid: false };
  }

  for (const entry of corpus) {
    const normalizedSource = normalizeForEvidenceMatch(entry.text);
    if (normalizedSource.includes(normalizedQuote)) {
      return { valid: true, matchedSource: entry.sourceDocument };
    }
  }

  return { valid: false };
}
