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
	return (
		<>
			<section id="studio-settings-general" tabIndex={-1}>
				<h3>
					{desktop
						? t('Exam settings', 'Thiết lập thi')
						: t('Time & attempts', 'Thời gian & Lượt làm bài')}
				</h3>
				<fieldset className="exam-rows" disabled={disabled}>
					<div>
						{toggle(t('Time limit', 'Giới hạn thời gian làm bài'), !!minutes, (on) =>
							form.setValue('timeMinutes', on ? 15 : null, {
								shouldDirty: true,
								shouldValidate: true,
							}),
						)}
						<input
							{...form.register('timeMinutes', {
								setValueAs: (v) => (v === '' ? null : Number(v)),
							})}
							aria-label={t('Time (minutes)', 'Thời gian (phút)')}
							type="number"
							min="0"
							value={minutes ?? ''}
							onChange={(event) =>
								form.setValue(
									'timeMinutes',
									event.target.value === '' ? null : Number(event.target.value),
									{ shouldDirty: true, shouldValidate: true },
								)
							}
						/>
						{t('minutes', 'phút')}
					</div>
					<div>
						{toggle(
							tablet
								? 'MaxAttempts'
								: t('Attempt limit', 'Số lượt tối đa (MaxAttempts, 1–1000)'),
							exam.maxAttempts !== null,
							(on) =>
								change({
									maxAttempts: on ? 1 : null,
									requireLogin: on || exam.requireLogin,
								}),
						)}
						<input
							type="number"
							min="1"
							max="1000"
							aria-label={t('Attempts', 'Lượt làm')}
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
						{exam.maxAttempts === 1
							? t('single attempt', 'lượt duy nhất')
							: t('attempts', 'lượt')}
					</div>
					<div>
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
						{scheduled &&
							(['opensAt', 'closesAt'] as const).map((key) => (
								<StudioSchedule
									key={key}
									disabled={disabled}
									label={key === 'opensAt' ? t('From', 'Từ') : t('To', 'đến')}
									value={exam[key]}
									invalid={invalid}
									onChange={(stamp) => change({ [key]: stamp })}
								/>
							))}
					</div>
					{invalid && (
						<p role="alert">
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
							<p role="alert">
								{t('Enter 1–1000 attempts.', 'Nhập từ 1 đến 1000 lượt.')}
							</p>
						)}
				</fieldset>
			</section>
			<section id="studio-settings-access" tabIndex={-1}>
				<h3>{t('Exam security', 'Bảo mật & Phòng chống gian lận')}</h3>
				<fieldset className="exam-rows" disabled={disabled}>
					{toggle(
						mobile
							? 'RequireLogin'
							: t(
									'Students must sign in',
									'Bắt buộc đăng nhập tài khoản học viên để làm bài',
								),
						exam.requireLogin,
						(on) => change({ requireLogin: on }),
						exam.maxAttempts !== null,
					)}
					{toggle(
						mobile
							? 'MonitorFocus'
							: t(
									'Require full screen and warn when leaving the tab',
									'Chế độ chống gian lận (Yêu cầu toàn màn hình, cảnh báo khi rời tab)',
								),
						exam.monitorFocus,
						(on) => change({ monitorFocus: on }),
					)}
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
										: t(
												'Shuffle questions',
												'Xáo trộn ngẫu nhiên thứ tự câu hỏi khi phát đề',
											),
									exam.shuffleQuestions,
									(on) => change({ shuffleQuestions: on }),
								)}
							</div>
							{toggle(
								mobile
									? 'ShuffleAnswers'
									: t(
											'Shuffle answers',
											'Xáo trộn ngẫu nhiên thứ tự phương án trả lời',
										),
								exam.shuffleAnswers,
								(on) => change({ shuffleAnswers: on }),
							)}
						</>
					)}
				</fieldset>
			</section>
			<section id="studio-settings-results" tabIndex={-1}>
				<h3>{t('Results & review', 'Hiển thị & Công bố kết quả')}</h3>
				<fieldset className="exam-rows" disabled={disabled}>
					{toggle(
						t(
							'Show scores after submission',
							'Cho phép học sinh xem điểm ngay sau khi nộp bài',
						),
						exam.showScore,
						(on) =>
							change({
								showScore: on,
								answerRelease: on
									? exam.answerRelease
									: scheduled
										? 'afterClose'
										: 'never',
							}),
					)}
					{tablet || desktop ? (
						<div className="studio-release-field">
							<strong>
								{desktop
									? t('Answer release', 'Công bố đáp án (AnswerRelease)')
									: 'AnswerRelease'}
							</strong>
							<StudioSelect
								aria-label="AnswerRelease"
								value={exam.answerRelease}
								disabled={disabled}
								options={[scheduled ? 'afterClose' : 'immediate', 'never'].map(
									(value) => ({ value, label: value }),
								)}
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
					) : (
						<>
							{toggle(
								scheduled
									? t(
											'Release answers and explanations after closing',
											'Hiển thị đáp án đúng & lời giải chi tiết sau khi kết thúc đợt thi',
										)
									: t(
											'Show answers after submission',
											'Hiển thị đáp án đúng & lời giải sau khi nộp bài',
										),
								exam.answerRelease === (scheduled ? 'afterClose' : 'immediate'),
								(on) =>
									change({
										answerRelease: on
											? scheduled
												? 'afterClose'
												: 'immediate'
											: 'never',
										showScore: exam.showScore || (on && !scheduled),
									}),
							)}
							{toggle(
								t(
									'Hide answers, show total only',
									'Ẩn hoàn toàn đáp án, chỉ công bố điểm tổng',
								),
								exam.answerRelease === 'never' && exam.showScore,
								(on) =>
									change({
										answerRelease: on
											? 'never'
											: scheduled
												? 'afterClose'
												: 'immediate',
										showScore: true,
									}),
							)}
						</>
					)}
					{!exam.showScore && (
						<p>
							{scheduled
								? t('Scores appear at closing.', 'Điểm được công bố khi đóng đề.')
								: t('Scores are hidden.', 'Điểm không được công bố.')}
						</p>
					)}
				</fieldset>
			</section>
		</>
	);
}
