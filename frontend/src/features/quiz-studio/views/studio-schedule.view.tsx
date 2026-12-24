import { useState } from 'react';
import { ChevronLeft, ChevronRight, Clock, Check } from '@/shared/icons';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover';
import { localize as t } from '@/lib/language';

const pad = (n: number) => String(n).padStart(2, '0');
function stamp(d: Date) {
	return (
		pad(d.getDate()) +
		'/' +
		pad(d.getMonth() + 1) +
		'/' +
		d.getFullYear() +
		', ' +
		pad(d.getHours()) +
		':' +
		pad(d.getMinutes())
	);
}
interface Props {
	label: string;
	value: string | null;
	invalid: boolean;
	disabled: boolean;
	onChange: (value: string) => void;
}
export function StudioSchedule({ label, value, invalid, disabled, onChange }: Props) {
	const [open, setOpen] = useState(false);
	const [selected, setSelected] = useState(() => (value ? new Date(value) : new Date()));
	const [month, setMonth] = useState(selected);
	const [hour, setHour] = useState('');
	const [minute, setMinute] = useState('');
	const year = month.getFullYear(),
		index = month.getMonth();
	const offset = (new Date(year, index, 1).getDay() + 6) % 7;
	const count = new Date(year, index + 1, 0).getDate();
	const valid =
		/^\d{1,2}$/.test(hour) &&
		/^\d{1,2}$/.test(minute) &&
		Number(hour) < 24 &&
		Number(minute) < 60;
	const visible = selected.getFullYear() === year && selected.getMonth() === index;
	const changeMonth = (step: number) => setMonth(new Date(year, index + step, 1));
	function toggle(next: boolean) {
		if (next) {
			const d = value ? new Date(value) : new Date();
			setSelected(d);
			setMonth(new Date(d.getFullYear(), d.getMonth(), 1));
			setHour(pad(d.getHours()));
			setMinute(pad(d.getMinutes()));
		}
		setOpen(next);
	}
	function apply() {
		if (!valid || disabled || !visible) return;
		const d = new Date(selected);
		d.setHours(Number(hour), Number(minute), 0, 0);
		onChange(d.toISOString());
		setOpen(false);
	}
	return (
		<span className="studio-schedule">
			{label}
			<Popover open={open} onOpenChange={toggle}>
				<PopoverTrigger>
					<button
						type="button"
						disabled={disabled}
						aria-invalid={invalid}
						aria-label={label + ' ' + (value ? stamp(new Date(value)) : '')}
					>
						{value ? stamp(new Date(value)) : t('Choose date', 'Chọn ngày')}
					</button>
				</PopoverTrigger>
				<PopoverContent
					className="studio-workbench-overlay studio-calendar"
					aria-label={label}
				>
					<header>
						<button
							type="button"
							aria-label={t('Previous month', 'Tháng trước')}
							onClick={() => changeMonth(-1)}
						>
							<ChevronLeft />
						</button>
						<strong aria-live="polite">
							{month.toLocaleDateString(t('en-GB', 'vi-VN'), {
								month: 'long',
								year: 'numeric',
							})}
						</strong>
						<button
							type="button"
							aria-label={t('Next month', 'Tháng sau')}
							onClick={() => changeMonth(1)}
						>
							<ChevronRight />
						</button>
					</header>
					<div className="studio-days">
						{t('Mo Tu We Th Fr Sa Su', 'T2 T3 T4 T5 T6 T7 CN')
							.split(' ')
							.map((day) => (
								<span key={day}>{day}</span>
							))}
						{Array.from({ length: count }, (_, i) => (
							<button
								key={i}
								type="button"
								style={i === 0 ? { gridColumnStart: offset + 1 } : undefined}
								aria-pressed={visible && selected.getDate() === i + 1}
								onClick={() => setSelected(new Date(year, index, i + 1))}
							>
								{i + 1}
							</button>
						))}
					</div>
					<footer>
						<Clock />
						<input
							inputMode="numeric"
							aria-label={t('Hours', 'Giờ')}
							maxLength={2}
							value={hour}
							onFocus={(e) => e.target.select()}
							onChange={(e) => setHour(e.target.value)}
							onKeyDown={(e) => {
								if (e.key === 'Enter') {
									e.preventDefault();
									apply();
								}
							}}
						/>
						:
						<input
							inputMode="numeric"
							aria-label={t('Minutes', 'Phút')}
							maxLength={2}
							value={minute}
							onFocus={(e) => e.target.select()}
							onChange={(e) => setMinute(e.target.value)}
							onKeyDown={(e) => {
								if (e.key === 'Enter') {
									e.preventDefault();
									apply();
								}
							}}
						/>
						<button
							type="button"
							disabled={!valid || disabled || !visible}
							onClick={apply}
						>
							<Check />
							{t('Apply', 'Áp dụng')}
						</button>
					</footer>
					{!valid && (
						<p role="alert">{t('Enter 00:00–23:59', 'Nhập giờ từ 00:00 đến 23:59')}</p>
					)}
				</PopoverContent>
			</Popover>
		</span>
	);
}
