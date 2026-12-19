import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { QuizCoverView } from '@/features/quizzes';
import { Bookmark, RotateCcw } from '@/shared/icons';
import { StudyMark } from '@/shared/icons/study-mark';
import { notify } from '@/shared/notify';
import { AnswerFeedbackBanner } from '@/shared/ui/answer-feedback';
import { AnswerOption, ReviewedOption } from '@/shared/ui/answer-option';
import { Button } from '@/shared/ui/button';
import { CompactCard } from '@/shared/ui/content-item';
import { IconButton } from '@/shared/ui/icon-button';
import { Mat } from '@/shared/ui/mat';
import { Progress } from '@/shared/ui/progress';
import { StudyBadge } from '@/shared/ui/study-badge';

const samples = [
	{
		id: 2, subjectName: 'Toán', title: 'Phân số',
		prompt: 'Phân số nào bằng 0,75?',
		choices: ['1/4', '3/4', '2/3', '4/5'], answer: '3/4',
		hint: 'Rút gọn 75/100.', explanation: 'Chia cả tử và mẫu cho 25, ta được 3/4.',
	},
	{
		id: 3, subjectName: 'Địa lý', title: 'Khám phá châu Á',
		prompt: 'Thủ đô của Nhật Bản là thành phố nào?',
		choices: ['Kyoto', 'Osaka', 'Hà Nội', 'Tokyo'], answer: 'Tokyo',
		hint: 'Tên thành phố bắt đầu bằng chữ T.', explanation: 'Tokyo là thủ đô của Nhật Bản.',
	},
	{
		id: 4, subjectName: 'Tiếng Việt', title: 'Dấu hỏi, dấu ngã',
		prompt: 'Từ nào viết đúng chính tả?',
		choices: ['Rực rỡ', 'Rực rở', 'Rựt rỡ', 'Rựt rở'], answer: 'Rực rỡ',
		hint: 'Tiếng thứ hai mang dấu ngã.', explanation: '“Rực rỡ” dùng để tả màu sắc tươi sáng, nổi bật.',
	},
];

const copy = {
	title: 'Học tiếp nhé!', practice: 'Luyện tập', hint: 'Gợi ý', submit: 'Kiểm tra',
	correct: 'Chuẩn rồi!', wrong: 'Chưa đúng', retry: 'Thử lại', reset: 'Làm lại',
	save: 'Lưu bài', saved: 'Đã lưu', unsaved: 'Đã bỏ lưu', streak: '7 ngày',
	selected: 'Đã chọn', rightAnswer: 'Đúng', progress: 'Tiến độ', points: 'điểm',
};

export function AquaGallery() {
	const [params] = useSearchParams();
	const sample = samples.find((item) => item.id === Number(params.get('sample'))) ?? samples[0];
	const previous = useRef(sample.id);
	const practice = useRef<HTMLDivElement>(null);
	useEffect(() => {
		if (previous.current !== sample.id) practice.current?.focus();
		previous.current = sample.id;
	}, [sample.id]);
	return (
		<div lang="vi" className="grid grid-cols-1 items-start gap-6 @[52rem]/gallery:grid-cols-[minmax(0,1fr)_18rem]">
			<div ref={practice} tabIndex={-1} role="group" aria-label={sample.prompt} className="min-w-0 scroll-mt-4 rounded-container">
				<Practice key={sample.id} sample={sample} />
			</div>
			<aside className="grid min-w-0 gap-3">
				<h2 className="type-h2">{copy.practice}</h2>
				{samples.map((item) => (
					<CompactCard
						key={item.id}
						title={item.title}
						to={APP_ROUTES.uiGallery + '?tab=aqua&sample=' + item.id}
						selected={sample.id === item.id}
						metadata={<span className="text-[0.9375rem] font-medium">{item.subjectName}</span>}
						preview={
							<div className="relative size-12 shrink-0 overflow-hidden rounded-control">
								<QuizCoverView quiz={{ ...item, thumbnail: null, subjectSlug: '', primaryTopicName: null }} />
							</div>
						}
					/>
				))}
			</aside>
		</div>
	);
}

function Practice({ sample }: { sample: (typeof samples)[number] }) {
	const [saved, setSaved] = useState(false);
	const [selected, setSelected] = useState('');
	const [hint, setHint] = useState(false);
	const [checked, setChecked] = useState(false);
	const question = useRef<HTMLHeadingElement>(null);
	const correct = selected === sample.answer;
	const answered = checked ? 8 : 7;
	const reset = () => {
		question.current?.focus();
		setChecked(false);
		setHint(false);
		setSelected('');
	};

	return (
		<section className="min-w-0 space-y-5 rounded-container border border-border-default bg-surface p-4 shadow-raised sm:p-6">
			<div className="flex items-center justify-between gap-2">
				<div className="space-y-3">
					<h1 className="type-h1">{copy.title}</h1>
					<div className="flex flex-wrap gap-x-5 gap-y-2">
						<StudyBadge kind="streak">{copy.streak}</StudyBadge>
						<StudyBadge kind="score">{(checked && correct ? 80 : 70) + ' ' + copy.points}</StudyBadge>
					</div>
				</div>
				<Mat className="w-1/4 max-w-24" />
			</div>
			<div className="flex items-center gap-3">
				<Progress value={answered} max={10} label={copy.progress} />
				<span className="shrink-0 text-base font-semibold tabular-nums">{answered}/10</span>
			</div>
			<div className="flex items-center justify-between gap-2">
				<h2 ref={question} tabIndex={-1} className="type-question scroll-mt-4 rounded-sm">{sample.prompt}</h2>
				<IconButton label={copy.save} aria-pressed={saved} onClick={() => {
					setSaved(!saved);
					notify.success(saved ? copy.unsaved : copy.saved);
				}}>
					<Bookmark aria-hidden="true" fill={saved ? 'currentColor' : 'none'} />
				</IconButton>
			</div>
			<div className="grid gap-3 sm:grid-cols-2">
				{sample.choices.map((choice) => checked ? (
					<ReviewedOption
						key={choice}
						text={choice}
						selected={selected === choice}
						correct={choice === sample.answer}
						selectionLabel={copy.selected}
						correctLabel={copy.rightAnswer}
						wrongLabel={copy.wrong}
					/>
				) : (
					<AnswerOption
						key={choice}
						text={choice}
						selected={selected === choice}
						onSelect={() => setSelected(choice)}
					/>
				))}
			</div>
			{hint && !checked && (
				<p role="status" className="rounded-control bg-brand-subtle p-3 text-brand-on-subtle">{sample.hint}</p>
			)}
			{checked && (
				<AnswerFeedbackBanner verdict={correct ? 'correct' : 'wrong'} title={correct ? copy.correct : copy.wrong}>
					<p>{sample.explanation}</p>
				</AnswerFeedbackBanner>
			)}
			<div className="flex flex-wrap items-center justify-between gap-3">
				<Button className="min-h-12 text-base disabled:opacity-100 disabled:bg-surface-muted disabled:text-text-subtle" variant="secondary" disabled={checked} aria-expanded={hint && !checked} onClick={() => setHint(!hint)}>
					<StudyMark kind="hint" className="size-5 text-brand-on-subtle" />{copy.hint}
				</Button>
				<Button className="text-base disabled:opacity-100 disabled:bg-surface-muted disabled:text-text-subtle" size="lg" disabled={!selected} onClick={checked ? reset : () => setChecked(true)}>
					{checked && <RotateCcw aria-hidden="true" />}
					{checked ? (correct ? copy.reset : copy.retry) : copy.submit}
				</Button>
			</div>
		</section>
	);
}
