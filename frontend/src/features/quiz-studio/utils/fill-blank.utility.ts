/// <reference lib="es2022.intl" />
import type { StudioQuestionValues } from '../configurations/quiz-studio.schema';

// Plain Unicode survives PlainText and Markdown without introducing a rendering dialect.
export const BLANK_MARKER = '⟦①⟧';

export function hasMultipleBlanks(text: string) {
	return text.indexOf(BLANK_MARKER) !== text.lastIndexOf(BLANK_MARKER);
}

export interface BlankEdit {
	text: string;
	variant: string;
	moving: boolean;
}

type Edit =
	| { error: 'multiple' | 'selection' | 'markup' | 'moveOnly' }
	| BlankEdit;

function touchesMarkup(text: string, start: number, end: number) {
	// Conservatively avoid splitting math, code, formatting and link targets.
	const before = text.slice(0, start);
	if (/[\x60$*_~[\]{}<>\\]/.test(text.slice(start, end)) || /\\$/.test(before)) return true;
	let closing = '';
	let linkDepth = 0;
	for (const match of before.matchAll(/^ {0,3}~{3,}|\x60+|\\.|\$\$?|\]\(|[()]/gm)) {
		const token = match[0].trim();
		if (closing) {
			if (token === closing) closing = '';
		} else if (linkDepth) {
			if (token === '(' || token === '](') linkDepth++;
			if (token === ')') linkDepth--;
		} else if (token === '](') linkDepth = 1;
		else if (token === '\\(') closing = '\\)';
		else if (token === '\\[') closing = '\\]';
		else if (/^[\x60$~]/.test(token)) closing = token;
	}
	// A cursor between the two characters of a link opener is also unsafe.
	return !!closing || linkDepth > 0 || (before.endsWith(']') && text[start] === '(');
}

// Textarea selection offsets count CRLF as a single LF. Keep the original line endings.
function sourceOffset(text: string, offset: number) {
	let index = 0;
	while (index < text.length && offset > 0) {
		index += text[index] === '\r' && text[index + 1] === '\n' ? 2 : 1;
		offset--;
	}
	return index + offset;
}

const segmenter = typeof Intl.Segmenter === 'function'
	? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : undefined;

function splitsCharacter(text: string, offset: number) {
	if (offset <= 0 || offset >= text.length) return false;
	if (segmenter) return segmenter.segment(text).containing(offset)?.index !== offset;
	return /[\uD800-\uDBFF\u200D]/.test(text.charAt(offset - 1)) ||
		/^[\p{M}\p{Emoji_Modifier}\u200D]/u.test(text.slice(offset)) ||
		(/\p{Regional_Indicator}$/u.test(text.slice(0, offset)) && /^\p{Regional_Indicator}/u.test(text.slice(offset)));
}

export function planBlankEdit(text: string, from: number, to: number, format: string): Edit {
	const start = sourceOffset(text, from);
	const end = sourceOffset(text, to);
	if (splitsCharacter(text, start) || splitsCharacter(text, end)) return { error: 'selection' };
	if (hasMultipleBlanks(text)) return { error: 'multiple' };
	const old = text.indexOf(BLANK_MARKER);
	const moving = old >= 0;
	if (start < 0 || end < start || end > text.length) return { error: 'selection' };
	if (moving && (end !== start || (start >= old && start <= old + BLANK_MARKER.length))) {
		return { error: 'moveOnly' };
	}
	const selected = text.slice(start, end);
	const variant = selected.trim();
	if (selected && (!variant || /[\r\n]/.test(selected))) return { error: 'selection' };
	if (format === 'MarkdownLatex' && (touchesMarkup(text, start, end) ||
		(moving && touchesMarkup(text, old, old)))) return { error: 'markup' };

	// Keep surrounding spaces in the prompt, not in the proposed answer.
	const left = start + selected.length - selected.trimStart().length;
	const right = left + variant.length;
	if (splitsCharacter(text, left) || splitsCharacter(text, right)) return { error: 'selection' };
	const offset = moving && old < start ? BLANK_MARKER.length : 0;
	const source = moving ? text.replace(BLANK_MARKER, '') : text;
	return {
		text: source.slice(0, left - offset) + BLANK_MARKER + source.slice(right - offset),
		variant,
		moving,
	};
}

// Publication rejects duplicates ignoring case, independently of grading sensitivity.
export const answerTextKey = (text: string) => text.trim().toUpperCase();

export function variantTarget(question: StudioQuestionValues, variant: string) {
	const rows = question.answers;
	if (variant) {
		const existing = rows.findIndex((row) =>
			answerTextKey(row.text) === answerTextKey(variant),
		);
		if (existing >= 0) {
			const row = rows[existing];
			if (!row.isCorrect || (question.caseSensitive && row.text.trim() !== variant)) {
				return { kind: 'conflict', index: existing } as const;
			}
			return { kind: 'reuse', index: existing } as const;
		}
	}
	const empty = rows.findIndex((row) =>
		row.id == null && row.isCorrect && !row.text.trim() && !row.explanation.trim(),
	);
	return empty < 0
		? { kind: 'append', index: rows.length } as const
		: { kind: 'fill', index: empty } as const;
}
