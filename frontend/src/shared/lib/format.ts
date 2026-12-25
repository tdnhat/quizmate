export const APP_TIMEZONE = 'Asia/Ho_Chi_Minh';
export const APP_LOCALE = 'vi-VN';

const dateTimeFormatter = new Intl.DateTimeFormat(APP_LOCALE, {
	timeZone: APP_TIMEZONE,
	day: '2-digit',
	month: '2-digit',
	year: 'numeric',
	hour: '2-digit',
	minute: '2-digit',
	hour12: false,
});

const dateFormatter = new Intl.DateTimeFormat(APP_LOCALE, {
	timeZone: APP_TIMEZONE,
	day: '2-digit',
	month: '2-digit',
	year: 'numeric',
});

const timeFormatter = new Intl.DateTimeFormat(APP_LOCALE, {
	timeZone: APP_TIMEZONE,
	hour: '2-digit',
	minute: '2-digit',
	hour12: false,
});

const weekdayFormatter = new Intl.DateTimeFormat(APP_LOCALE, {
	timeZone: APP_TIMEZONE,
	weekday: 'long',
});

function toValidDate(value: string | number | Date | null | undefined): Date | null {
	if (value === null || value === undefined || value === '') return null;
	const date = value instanceof Date ? value : new Date(value);
	return Number.isNaN(date.getTime()) ? null : date;
}

export function formatLocalDateTime(value: string | number | Date | null | undefined): string {
	const date = toValidDate(value);
	if (!date) return '—';
	return dateTimeFormatter.format(date);
}

export function formatLocalDate(value: string | number | Date | null | undefined): string {
	const date = toValidDate(value);
	if (!date) return '—';
	return dateFormatter.format(date);
}

/**
 * Formats a UTC schedule timestamp (e.g. weekly parent report sent at 01:00 UTC Mondays)
 * into natural Vietnamese local time (`Asia/Ho_Chi_Minh`, e.g. `08:00 sáng Thứ 2`).
 */
export function formatWeeklyDigestSchedule(
	value: string | number | Date = '2026-01-05T01:00:00Z',
): string {
	const date = toValidDate(value);
	if (!date) return '08:00 sáng Thứ 2';
	const timePart = timeFormatter.format(date);
	const hour = Number(timePart.split(':')[0] ?? 0);
	const period = hour < 12 ? 'sáng' : hour < 18 ? 'chiều' : 'tối';
	const weekdayRaw = weekdayFormatter.format(date);
	const weekday = weekdayRaw.replace('Thứ Hai', 'Thứ 2').replace('Thứ Ba', 'Thứ 3').replace('Thứ Tư', 'Thứ 4').replace('Thứ Năm', 'Thứ 5').replace('Thứ Sáu', 'Thứ 6').replace('Thứ Bảy', 'Thứ 7');
	return `${timePart} ${period} ${weekday}`;
}

/** CR-08: Always display join codes in uppercase trimmed format. */
export function formatJoinCode(code: string): string {
	return code.trim().toUpperCase();
}

export function formatPercent(value: number | null | undefined, digits = 0): string {
	if (value === null || value === undefined || !Number.isFinite(value)) return '0%';
	return `${value.toFixed(digits)}%`;
}

export function formatDuration(totalSeconds: number | null | undefined): string {
	if (totalSeconds === null || totalSeconds === undefined || !Number.isFinite(totalSeconds)) {
		return '00:00';
	}
	const safe = Math.max(0, Math.floor(totalSeconds));
	const hours = Math.floor(safe / 3600);
	const minutes = Math.floor((safe % 3600) / 60);
	const seconds = safe % 60;
	if (hours > 0) {
		return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
	}
	return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
