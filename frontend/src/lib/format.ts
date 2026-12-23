import { isVietnamese } from './language';
import { parseServerDate } from './server-date';

const APP_LOCALE = isVietnamese ? 'vi-VN' : 'en-GB';

const dateFormatter = new Intl.DateTimeFormat(APP_LOCALE, {
	day: '2-digit',
	month: '2-digit',
	year: 'numeric',
});

const dateTimeFormatter = new Intl.DateTimeFormat(APP_LOCALE, {
	day: '2-digit',
	month: '2-digit',
	year: 'numeric',
	hour: '2-digit',
	minute: '2-digit',
	hour12: false,
});

const timeFormatter = new Intl.DateTimeFormat(APP_LOCALE, {
	hour: '2-digit',
	minute: '2-digit',
	hour12: false,
});

const relativeFormatter = new Intl.RelativeTimeFormat(APP_LOCALE, { numeric: 'auto' });

export function formatDate(value: string | Date | null | undefined): string {
	const date = parseServerDate(value);
	return date ? dateFormatter.format(date) : '';
}

export function formatDateTime(value: string | Date | null | undefined): string {
	const date = parseServerDate(value);
	return date ? dateTimeFormatter.format(date) : '';
}

export function formatTime(value: string | Date | null | undefined): string {
	const date = parseServerDate(value);
	return date ? timeFormatter.format(date) : '';
}

export function formatRelative(
	value: string | Date | null | undefined,
	now: Date = new Date(),
): string {
	const date = parseServerDate(value);
	if (!date) return '';

	const diffSeconds = Math.round((date.getTime() - now.getTime()) / 1000);
	const absSeconds = Math.abs(diffSeconds);

	if (absSeconds < 60) {
		return relativeFormatter.format(diffSeconds, 'second');
	}
	const diffMinutes = Math.round(diffSeconds / 60);
	if (Math.abs(diffMinutes) < 60) {
		return relativeFormatter.format(diffMinutes, 'minute');
	}
	const diffHours = Math.round(diffMinutes / 60);
	if (Math.abs(diffHours) < 24) {
		return relativeFormatter.format(diffHours, 'hour');
	}
	const diffDays = Math.round(diffHours / 24);
	return relativeFormatter.format(diffDays, 'day');
}

export function formatDuration(totalSeconds: number): string {
	if (!Number.isFinite(totalSeconds)) return '—';
	const safe = Math.max(0, Math.floor(totalSeconds));
	const minutes = Math.floor(safe / 60);
	const seconds = safe % 60;
	const clock = [minutes % 60, seconds].map((value) => String(value).padStart(2, '0'));
	if (minutes >= 60) return [Math.floor(minutes / 60), ...clock].join(':');
	return [minutes, clock[1]].join(':');
}

const pointsFormatter = new Intl.NumberFormat(APP_LOCALE, { maximumFractionDigits: 2 });

/** Scores and earned points may be fractional (partial credit, time bonus); shows at most two decimals. */
export function formatPoints(value: number | null | undefined): string {
	return pointsFormatter.format(value ?? 0);
}

export function formatPassRate(rate: number): string {
	return `${Math.round(rate * 100)}%`;
}

/** `1 question`, `2 questions`. Pass `plural` for irregular words. */
export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
	if (isVietnamese) {
		const units: Record<string, string> = {
			question: 'câu hỏi',
			topic: 'chủ đề',
			play: 'lượt chơi',
			challenge: 'thử thách',
			space: 'ô',
		};
		if (units[singular]) return `${count} ${units[singular]}`;
	}
	return `${count} ${count === 1 ? singular : plural}`;
}
