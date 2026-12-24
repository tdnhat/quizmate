import { StudioSelect } from './studio-select.view';
import { useMediaQuery } from '@/shared/hooks/use-media-query';
import { StudioSchedule } from './studio-schedule.view';
import { useWatch, type UseFormReturn } from 'react-hook-form';
import { localize as t } from '@/lib/language';
import { examDefaults, type QuizStudioFormValues } from '../configurations/quiz-studio.schema';

type Exam = NonNullable<QuizStudioFormValues['examSettings']>;

export function ExamControls({
	form,
	disabled,
}: {
	form: UseFormReturn<QuizStudioFormValues>;
	disabled: boolean;
}) {
	const [settings, minutes] = useWatch({
		control: form.control,
		name: ['examSettings', 'timeMinutes'],
	});
	const exam = settings ?? examDefaults;
	const desktop = useMediaQuery('(min-width: 64rem)');
	const tablet = useMediaQuery('(min-width: 40rem) and (max-width: 63.999rem)');
	const mobile = useMediaQuery('(max-width: 39.999rem)');
	const scheduled = exam.opensAt !== null || exam.closesAt !== null;
	const change = (next: Partial<Exam>) =>
		form.setValue(
			'examSettings',
			{ ...exam, ...next },
			{ shouldDirty: true, shouldValidate: true },
		);
	const toggle = (
		label: string,
		checked: boolean,
		apply: (value: boolean) => void,
		locked = false,
	) => (
		<label>
			<input
				type="checkbox"
				checked={checked}
				disabled={disabled || locked}
				onChange={(event) => apply(event.target.checked)}
			/>
			{label}
		</label>
	);
	const invalid =
		scheduled &&
		(!exam.opensAt || !exam.closesAt || Date.parse(exam.opensAt) >= Date.parse(exam.closesAt));
	const answerReleaseLabel = (value: Exam['answerRelease']) => {
		if (value === 'immediate')
			return t('immediate (Right after submit)', 'immediate (Ngay sau khi nộp)');
		if (value === 'afterClose')
			return t('afterClose (After closing)', 'afterClose (Sau khi đóng đề)');
		return t('never (Never)', 'never (Không bao giờ)');
	};
	return (
		<section
			id="studio-settings-general"
			tabIndex={-1}
			className="space-y-4 rounded-container border border-border-control bg-surface p-5"
		>
			<h3 className="font-semibold text-text-default">
				{desktop
					? t('Exam settings (ExamSettings)', 'Thiết lập thi (ExamSettings)')
					: t('Time & attempts', 'Thời gian & Lượt làm bài')}
			</h3>
			<fieldset className="space-y-4" disabled={disabled}>
				<div className="grid gap-4 sm:grid-cols-2">
					<div className="space-y-1.5">
						{toggle(
							tablet
								? 'MaxAttempts'
								: t(
										'Max attempts (1–1000)',
										'Số lượt tối đa (MaxAttempts, 1–1000)',
									),
							exam.maxAttempts !== null,
							(on) =>
								change({
									maxAttempts: on ? 1 : null,
									requireLogin: on || exam.requireLogin,
								}),
						)}
						<div className="flex items-center gap-2">
							<input
								type="number"
								min="1"
								max="1000"
								aria-label={t('Attempts', 'Lượt làm')}
								className="studio-select w-28"
								value={exam.maxAttempts ?? ''}
								onChange={(event) =>
									change({
										maxAttempts:
											event.target.value === ''
												? null
												: Number(event.target.value),
										requireLogin: true,
									})
								}
							/>
							<span className="text-sm text-text-secondary">
								{exam.maxAttempts === 1
									? t('single attempt', 'lượt duy nhất')
									: t('attempts', 'lượt')}
							</span>
						</div>
					</div>
					<div className="studio-release-field space-y-1.5">
						<strong className="text-sm font-medium text-text-default">
							{desktop
								? t('Answer release', 'Công bố đáp án (AnswerRelease)')
								: 'AnswerRelease'}
						</strong>
						<StudioSelect
							aria-label="AnswerRelease"
							value={exam.answerRelease}
							disabled={disabled}
							options={(['immediate', 'afterClose', 'never'] as const)
								.filter((v) => scheduled || v !== 'afterClose')
								.map((value) => ({ value, label: answerReleaseLabel(value) }))}
							onValueChange={(value) => {
								if (
									value !== 'immediate' &&
									value !== 'afterClose' &&
									value !== 'never'
								)
									return;
								change({
									answerRelease: value,
									showScore: exam.showScore || value === 'immediate',
								});
							}}
						/>
					</div>
					<div className="space-y-1.5 sm:col-span-2">
						{toggle(t('Schedule', 'Thời gian mở đề'), scheduled, (on) =>
							change(
								on
									? {
											answerRelease:
												exam.answerRelease === 'immediate'
													? 'afterClose'
													: exam.answerRelease,
											opensAt: new Date().toISOString(),
											closesAt: new Date(Date.now() + 86400000).toISOString(),
										}
									: {
											opensAt: null,
											closesAt: null,
											answerRelease:
												exam.answerRelease === 'afterClose'
													? 'never'
													: exam.answerRelease,
										},
							),
						)}
						{scheduled && (
							<div className="grid gap-3 sm:grid-cols-2">
								{(['opensAt', 'closesAt'] as const).map((key) => (
									<StudioSchedule
										key={key}
										disabled={disabled}
										label={
											key === 'opensAt'
												? t('Opens at (OpensAt)', 'Mở từ (OpensAt)')
												: t('Closes at (ClosesAt)', 'Đóng lúc (ClosesAt)')
										}
										value={exam[key]}
										invalid={invalid}
										onChange={(stamp) => change({ [key]: stamp })}
									/>
								))}
							</div>
						)}
					</div>
					<div className="space-y-1.5 sm:col-span-2">
						{toggle(t('Time limit', 'Giới hạn thời gian làm bài'), !!minutes, (on) =>
							form.setValue('timeMinutes', on ? 15 : null, {
								shouldDirty: true,
								shouldValidate: true,
							}),
						)}
						<div className="flex items-center gap-2">
							<input
								{...form.register('timeMinutes', {
									setValueAs: (v) => (v === '' ? null : Number(v)),
								})}
								aria-label={t('Time (minutes)', 'Thời gian (phút)')}
								type="number"
								min="0"
								className="studio-select w-28"
								value={minutes ?? ''}
								onChange={(event) =>
									form.setValue(
										'timeMinutes',
										event.target.value === ''
											? null
											: Number(event.target.value),
										{ shouldDirty: true, shouldValidate: true },
									)
								}
							/>
							<span className="text-sm text-text-secondary">
								{t('minutes', 'phút')}
							</span>
						</div>
					</div>
				</div>
				{invalid && (
					<p role="alert" className="text-sm text-danger">
						{t(
							'Choose an end after the start.',
							'Thời gian đóng đề phải sau thời gian mở đề.',
						)}
					</p>
				)}
				{exam.maxAttempts !== null &&
					(!Number.isInteger(exam.maxAttempts) ||
						exam.maxAttempts < 1 ||
						exam.maxAttempts > 1000) && (
						<p role="alert" className="text-sm text-danger">
							{t('Enter 1–1000 attempts.', 'Nhập từ 1 đến 1000 lượt.')}
						</p>
					)}
				<div className="grid gap-3 border-t border-border-default pt-4 sm:grid-cols-2">
					<div id="studio-settings-access" tabIndex={-1} className="contents">
						{toggle(
							mobile ? 'RequireLogin' : t('Require sign-in', 'Bắt buộc đăng nhập'),
							exam.requireLogin,
							(on) => change({ requireLogin: on }),
							exam.maxAttempts !== null,
						)}
						{toggle(
							mobile
								? 'MonitorFocus'
								: t('Monitor tab switching', 'Giám sát chuyển tab'),
							exam.monitorFocus,
							(on) => change({ monitorFocus: on }),
						)}
					</div>
					{mobile && exam.shuffleQuestions === exam.shuffleAnswers ? (
						<div id="studio-settings-shuffle" tabIndex={-1}>
							{toggle('ShuffleQuestions & Answers', exam.shuffleQuestions, (on) =>
								change({ shuffleQuestions: on, shuffleAnswers: on }),
							)}
						</div>
					) : (
						<>
							<div id="studio-settings-shuffle" tabIndex={-1}>
								{toggle(
									mobile
										? 'ShuffleQuestions'
										: t('Shuffle questions', 'Trộn câu hỏi'),
									exam.shuffleQuestions,
									(on) => change({ shuffleQuestions: on }),
								)}
							</div>
							{toggle(
								mobile ? 'ShuffleAnswers' : t('Shuffle answers', 'Trộn đáp án'),
								exam.shuffleAnswers,
								(on) => change({ shuffleAnswers: on }),
							)}
						</>
					)}
					<div id="studio-settings-results" tabIndex={-1} className="contents">
						{toggle(t('Show score', 'Hiển thị điểm'), exam.showScore, (on) =>
							change({
								showScore: on,
								answerRelease: on
									? exam.answerRelease
									: scheduled
										? 'afterClose'
										: 'never',
							}),
						)}
					</div>
				</div>
				{!exam.showScore && (
					<p className="text-sm text-text-secondary">
						{scheduled
							? t('Scores appear at closing.', 'Điểm được công bố khi đóng đề.')
							: t('Scores are hidden.', 'Điểm không được công bố.')}
					</p>
				)}
			</fieldset>
		</section>
	);
}
