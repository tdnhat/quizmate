import { useState } from 'react';
import type { ReactNode } from 'react';
import { localize } from '@/lib/language';
import {
	Clock,
	Eye,
	FileCog,
	Settings,
	Lock,
	Users,
	RotateCcw,
	GraduationCap,
	Shuffle,
	Link,
	BarChart3,
} from '@/shared/icons';
import { QUIZ_STUDIO_MESSAGES as M } from '../configurations/messages.const';

interface ManagementAction {
	key: string;
	label: string;
	disabled?: boolean;
	onSelect: () => void;
}

interface Props {
	exam: NonNullable<
		import('../configurations/quiz-studio.schema').QuizStudioFormValues['examSettings']
	>;
	onReset: () => void;
	onExport: () => void;
	quizTitle: string;
	timeMinutes: number | null;
	canSave: boolean;
	isSaving: boolean;
	managementActions: ManagementAction[];
	onSave: () => void;
	onBackToEditor: () => void;
	children: ReactNode;
}

export function StudioSettingsWorkspaceView({
	quizTitle,
	exam,
	onReset,
	onExport,
	timeMinutes,
	canSave,
	isSaving,
	managementActions,
	onSave,
	onBackToEditor,
	children,
}: Props) {
	const [section, setSection] = useState('general');
	const sections = [
		{ key: 'general', icon: Settings, label: localize('General', 'Cấu hình chung') },
		{ key: 'access', icon: Lock, label: localize('Exam security', 'Bảo mật & Giám sát thi') },
		{ key: 'shuffle', icon: Shuffle, label: localize('Shuffle', 'Xáo trộn đề thi') },
		{
			key: 'grading',
			icon: GraduationCap,
			label: localize('Grading & answers', 'Quy tắc chấm điểm & Đáp án'),
		},
		{
			key: 'results',
			icon: BarChart3,
			label: localize('Results & review', 'Hiển thị & Xem lại kết quả'),
		},
	];
	return (
		<div className="studio-layout studio-settings">
			{/* Left Column — Section Nav */}
			<nav
				aria-label={M.settings}
				className="hidden min-h-0 flex-col border-r border-[var(--studio-border)] bg-[var(--studio-surface-subtle)] overflow-y-auto px-4 py-6 lg:flex"
			>
				<h2 className="mb-2 px-2 font-mono text-[12px] font-medium uppercase tracking-wider text-[var(--studio-ink-muted)]">
					{localize('Quiz settings', 'Cài đặt đề thi')}
				</h2>
				<div className="studio-section-links">
					{sections.map(({ key, icon: Icon, label }) => (
						<button
							key={key}
							type="button"
							aria-current={section === key ? 'location' : undefined}
							onClick={() => {
								setSection(key);
								const target = document.getElementById('studio-settings-' + key);
								target?.focus({ preventScroll: true });
								target?.scrollIntoView({ block: 'start' });
							}}
						>
							<Icon aria-hidden="true" />
							{label}
						</button>
					))}
				</div>

				<div className="studio-section-links">
					<button type="button" onClick={onExport}>
						<Link aria-hidden="true" />
						{localize('Export for LMS', 'Tích hợp LMS & Xuất dữ liệu')}
					</button>
					<hr className="my-3 border-[var(--studio-border)]" />
					<button type="button" disabled={isSaving} onClick={onReset}>
						<RotateCcw aria-hidden="true" />
						{localize('Reset defaults', 'Đặt lại mặc định')}
					</button>
				</div>
				{managementActions.length > 0 && (
					<div className="mt-4 space-y-1 border-t border-[var(--studio-border)] pt-3">
						{managementActions.map((action) => (
							<button
								key={action.key}
								type="button"
								disabled={action.disabled}
								onClick={action.onSelect}
								className="flex min-h-9 w-full items-center gap-2 rounded-[var(--studio-radius-sm)] px-2.5 text-left text-[13px] font-medium text-[var(--studio-error)] hover:bg-[var(--studio-error-soft)] disabled:opacity-45"
							>
								<FileCog className="size-3.5" aria-hidden="true" />
								{action.label}
							</button>
						))}
					</div>
				)}
			</nav>

			{/* Center Column — Settings Form */}
			<div className="studio-settings-body flex min-h-0 min-w-0 flex-col bg-[var(--studio-bg-deep)] lg:overflow-y-auto">
				<div className="mx-auto w-full max-w-[58rem] px-4 py-6 md:px-[22px]">
					<header className="mb-5">
						<h2
							id="studio-settings-heading"
							tabIndex={-1}
							className="text-xl font-semibold uppercase text-[var(--studio-ink)] focus:outline-none"
						>
							{localize(
								'Quiz settings & configuration',
								'Cài đặt & Thiết lập đề thi',
							)}
						</h2>
						<p className="mt-1 text-[13px] text-[var(--studio-ink-muted)]">
							{quizTitle.trim() || M.preview.untitled} ·{' '}
							{localize('Quiz configuration', 'Cấu hình chi tiết kỳ thi')}
						</p>
					</header>
					{children}
				</div>
			</div>

			{/* Right Column — Summary */}
			<aside className="min-h-0 flex-col bg-[var(--studio-bg-deep)] p-4 flex xl:overflow-y-auto xl:py-6 xl:pl-0 xl:pr-6">
				<div className="space-y-3 rounded-[var(--studio-radius-lg)] border border-[var(--studio-border)] bg-[var(--studio-surface)] p-4">
					<h2 className="font-mono text-[12px] font-medium uppercase tracking-wider text-[var(--studio-ink-muted)]">
						{localize('Settings summary', 'Tổng hợp thiết lập')}
					</h2>
					<dl className="exam-summary">
						{(
							[
								[
									Clock,
									localize('Duration', 'Thời gian'),
									timeMinutes
										? timeMinutes + localize(' minutes', ' phút')
										: localize('Unlimited', 'Không giới hạn'),
								],
								[
									Users,
									localize('Attempts', 'Lượt làm'),
									exam.maxAttempts
										? exam.maxAttempts + localize(' attempts', ' lượt')
										: localize('Unlimited', 'Không giới hạn'),
								],
								[
									Lock,
									localize('Security', 'Bảo mật'),
									[
										exam.requireLogin && localize('Sign-in', 'Đăng nhập'),
										exam.monitorFocus &&
											localize('Full screen', 'Toàn màn hình'),
									]
										.filter(Boolean)
										.join(' + ') || localize('Standard', 'Thông thường'),
								],
								[
									Shuffle,
									localize('Shuffle', 'Xáo trộn'),
									[
										exam.shuffleQuestions && localize('Questions', 'Câu hỏi'),
										exam.shuffleAnswers && localize('answers', 'đáp án'),
									]
										.filter(Boolean)
										.join(' & ') || localize('Off', 'Tắt'),
								],
								[
									Eye,
									localize('Results', 'Kết quả'),
									exam.answerRelease === 'afterClose'
										? exam.showScore
											? localize(
													'Score now, review at close',
													'Điểm ngay, lời giải khi đóng',
												)
											: localize(
													'Review after closing',
													'Điểm và lời giải khi đóng',
												)
										: exam.answerRelease === 'immediate'
											? localize(
													'Score + review',
													'Điểm + Lời giải (sau khi nộp)',
												)
											: exam.showScore
												? localize('Score only', 'Chỉ điểm tổng')
												: exam.closesAt
													? localize('Score at close', 'Điểm khi đóng đề')
													: localize('Hidden', 'Ẩn kết quả'),
								],
							] as const
						).map(([Icon, label, value]) => (
							<div key={label}>
								<dt>
									<Icon aria-hidden="true" />
									{label}
								</dt>
								<dd>{value}</dd>
							</div>
						))}
					</dl>
					<div className="space-y-2 border-t border-[var(--studio-border)] pt-3">
						<button
							type="button"
							disabled={!canSave || isSaving}
							aria-busy={isSaving}
							aria-keyshortcuts="Control+s Meta+s"
							onClick={onSave}
							className="studio-btn min-h-8 w-full rounded-[var(--studio-radius-sm)] border border-[var(--studio-accent)]/60 bg-[var(--studio-accent-soft)] text-[13px] font-semibold text-[var(--studio-accent-bright)] shadow-none hover:bg-[var(--studio-accent)] hover:text-[var(--text-on-brand)]"
						>
							{localize('Save settings', 'Lưu cài đặt')}{' '}
							<kbd aria-hidden="true">Ctrl S</kbd>
						</button>
						<button
							type="button"
							disabled={isSaving}
							onClick={onBackToEditor}
							className="studio-btn min-h-8 w-full rounded-[var(--studio-radius-sm)] border border-[var(--studio-border-strong)] bg-[var(--studio-bg)] text-[13px] font-medium text-[var(--studio-ink-muted)] shadow-none hover:bg-[var(--studio-hover)] hover:text-[var(--studio-ink)]"
						>
							{localize('Cancel', 'Hủy bỏ')}
						</button>
					</div>
				</div>
			</aside>
		</div>
	);
}
