import type { Question } from './data.ts';

const decimal = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
const root = /^([+-]?)(?:√([0-9]+(?:\.[0-9]+)?)|sqrt\(([0-9]+(?:\.[0-9]+)?)\))$/i;

function operand(text: string) {
  if (decimal.test(text)) return Number(text);
  const match = root.exec(text);
  if (match) return (match[1] === '-' ? -1 : 1) * Math.sqrt(Number(match[2] ?? match[3]));
  return NaN;
}

export function parseNumeric(raw: string): number | null {
  if (raw.length > 100) return null;
  const input = raw.normalize('NFKC').trim().replace(/−/g, '-').replace(/÷/g, '/');
  const percent = input.endsWith('%');
  const parts = (percent ? input.slice(0, -1) : input).split('/').map(part => part.trim());
  if (parts.length > 2) return null;
  const numerator = operand(parts[0]);
  const denominator = parts.length === 2 ? operand(parts[1]) : 1;
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator === 0) return null;
  const value = numerator / denominator / (percent ? 100 : 1);
  return Number.isFinite(value) ? value : null;
}

export function checkAnswer(question: Question, response: number) {
  if (!Number.isFinite(response)) return false;
  if (question.options) return question.answer === response;
  return Math.abs(question.answer - response) <= 1e-6 * Math.max(1, Math.abs(question.answer));
}
