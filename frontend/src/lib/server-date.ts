const HAS_TZ_OFFSET_RE = /(?:Z|[+-]\d{2}:?\d{2})$/i;

/**
 * Parses a server timestamp. ISO strings without an explicit timezone offset
 * are treated as UTC (D4) so local display matches the user's browser timezone.
 */
export function parseServerDate(value: string | Date | null | undefined): Date | null {
	if (!value) return null;
	if (value instanceof Date) {
		return Number.isNaN(value.getTime()) ? null : value;
	}

	const trimmed = value.trim();
	if (!trimmed) return null;

	const normalized =
		trimmed.includes('T') && !HAS_TZ_OFFSET_RE.test(trimmed) ? `${trimmed}Z` : trimmed;
	const parsed = new Date(normalized);
	return Number.isNaN(parsed.getTime()) ? null : parsed;
}
