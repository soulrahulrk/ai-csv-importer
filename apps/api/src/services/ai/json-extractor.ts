/**
 * LLMs occasionally wrap JSON in markdown fences or add stray whitespace even
 * when told not to. This extracts the JSON object defensively instead of
 * trusting `response.text` to be parseable as-is.
 */
export function extractJsonObject(text: string): unknown {
  const trimmed = text.trim();

  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const candidate = fenceMatch ? (fenceMatch[1] ?? '') : trimmed;

  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start !== -1 && end !== -1 && end > start) {
      return JSON.parse(candidate.slice(start, end + 1));
    }
    throw new Error('Model response did not contain a parseable JSON object.');
  }
}
