import type { LlmsTxtContent } from '../types.js';

export function formatLlmsTxt(content: LlmsTxtContent): string {
  const lines: string[] = [];

  lines.push(`# ${content.title}`);
  lines.push('');

  if (content.description) {
    lines.push(content.description);
    lines.push('');
  }

  const sortedSections = [...content.sections].sort((a, b) => a.priority - b.priority);

  for (const section of sortedSections) {
    lines.push(`## ${section.title}`);
    lines.push('');
    lines.push(section.content.trim());
    lines.push('');
  }

  return lines.join('\n');
}

export function validateLlmsTxt(content: LlmsTxtContent): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!content.title?.trim()) errors.push('Title is required');
  if (!content.description?.trim()) errors.push('Description is required');
  if (!content.sections?.length) errors.push('At least one section is required');

  for (const section of content.sections) {
    if (!section.title?.trim()) errors.push('Section title is required');
    if (!section.content?.trim()) errors.push(`Section "${section.title}" is missing content`);
  }

  return { valid: errors.length === 0, errors };
}
