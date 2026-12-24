import { useState } from 'react';
import { localize } from '@/lib/language';
import {
	BookOpen,
	Clock,
	Star,
	Calculator,
	Languages,
	FlaskConical,
	CodeXml,
	Dna,
	Landmark,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { APP_ROUTES as R } from '@/config/app-routes';
import { useQuery } from '@tanstack/react-query';
import { useSubjects, subjectLabel } from '@/features/curriculum';
import { quizzesApi, quizzesKeys } from '@/features/quizzes';
import { Skeleton } from '@/shared/ui/skeleton';
import { LoadError } from '@/shared/ui/load-error';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { SelectField, SelectOption } from '@/shared/ui/select-field';

import { LANDING_MESSAGES as M } from '../configurations/messages.const';

type FeaturesSectionProps = { onBrowse: (search: string) => void };

function BrowseQuizzes({ onBrowse }: FeaturesSectionProps) {
	const [difficulty, setDifficulty] = useState('all');
	return (
		<form
			className="space-y-4"
			role="search"
			aria-label={M.search}
			onSubmit={(e) => {
				e.preventDefault();
				const params = new URLSearchParams();
				const search = String(new FormData(e.currentTarget).get('search') ?? '').trim();
				if (search) params.set('search', search);
				if (difficulty !== 'all') params.set('difficulty', difficulty);
				onBrowse(params.toString());
			}}
		>
			<label className="grid gap-2 text-sm font-medium">
				{M.search}
				<Input
					name="search"
					type="search"
					placeholder={M.searchHint}
					maxLength={120}
					className="h-11"
				/>
			</label>
			<div className="flex flex-wrap gap-2">
				<SelectField
					aria-label={M.difficulty}
					className="min-h-11 min-w-36 flex-1"
					value={difficulty}
					onChange={setDifficulty}
				>
					<SelectOption value="all">{M.allLevels}</SelectOption>
					{Object.entries(M.levels).map(([level, label]) => (
						<SelectOption key={level} value={level}>
							{label}
						</SelectOption>
					))}
				</SelectField>
				<Button type="submit" variant="outline" className="min-h-11">
					{M.browse}
				</Button>
			</div>
		</form>
	);
}

const steps = [
	localize('Choose a quiz', 'Chọn bộ đề phù hợp'),
	localize('Practise and score', 'Làm bài và nhận điểm'),
	localize('Review mistakes', 'Ôn tập đúng câu sai'),
	localize('Ask the AI tutor', 'Hỏi gia sư AI'),
];
const filter = {
	page: 1,
	pageSize: 3,
	isPublic: true,
	practiceOnly: true,
	sortBy: 'createdAt',
	isDescending: true,
};
function subjectIcon(name: string) {
	if (/toán|math/i.test(name)) return Calculator;
	if (/tiếng anh|english/i.test(name)) return Languages;
	if (/khoa học|science/i.test(name)) return FlaskConical;
	if (/tin học|comput/i.test(name)) return CodeXml;
	if (/sinh học|biology/i.test(name)) return Dna;
	if (/lịch sử|history/i.test(name)) return Landmark;
	return BookOpen;
}
function cover(subject: string) {
	if (/toán|math/i.test(subject)) return '/light-cyan/math.png';
	if (/tiếng anh|english/i.test(subject)) return '/light-cyan/english.png';
	if (/khoa học|science|vật l[ií]/i.test(subject)) return '/light-cyan/science.png';
	return '/light-cyan/group.png';
}
export function FeaturesSectionView({ onBrowse }: FeaturesSectionProps) {
	const subjects = useSubjects({ discover: true, page: 1, pageSize: 6 });
	const quizzes = useQuery({
		queryKey: quizzesKeys.list(filter),
		queryFn: () => quizzesApi.list(filter),
		meta: { skipGlobalError: true },
	});
	return (
		<>
			<section id="features" className="hidden border-y bg-surface-default lg:block">
				<div className="mx-auto max-w-[76.5rem] space-y-6 px-6 py-12">
					<h2 className="type-h2">
						{localize('Learning with QuizMate', 'Quy trình học tập trên QuizMate')}
					</h2>
					<ol className="grid grid-cols-4 gap-6">
						{steps.map((step, i) => (
							<li key={step} className="space-y-2">
								<p className="type-caption font-mono tabular-nums text-brand-default">
									{localize('STEP', 'BƯỚC')} {String(i + 1).padStart(2, '0')}
								</p>
								<h3 className="type-h3">{step}</h3>
								<p className="type-small text-text-subtle">
									{
										[
											M.browseDescription,
											localize(
												'See your results after practice.',
												'Xem kết quả sau mỗi lần luyện tập.',
											),
											localize(
												'Focus on questions you missed.',
												'Xem lại lời giải và luyện những câu còn vướng.',
											),
											localize(
												'Ask for a step-by-step explanation.',
												'Đặt câu hỏi để hiểu rõ từng bước giải.',
											),
										][i]
									}
								</p>
							</li>
						))}
					</ol>
				</div>
			</section>
			<section
				id="catalog"
				className="mx-auto max-w-[76.5rem] space-y-5 px-4 pb-10 md:px-6 lg:py-12"
			>
				<div className="flex flex-wrap items-center justify-between gap-3">
					<h2 className="type-h3 lg:type-h1">
						{localize('Subjects and featured quizzes', 'Môn học & bộ đề nổi bật')}
					</h2>
					<Link
						to={R.quizzesAll}
						className="type-small font-semibold text-brand-default hover:underline"
					>
						{localize('View all', 'Xem tất cả')}
					</Link>
				</div>
				<div className="hidden lg:block">
					{subjects.isLoading ? (
						<Skeleton className="h-28" />
					) : subjects.isError ? (
						<LoadError mode="inline" onRetry={() => void subjects.refetch()} />
					) : (
						<div className="grid grid-cols-6 gap-3">
							{subjects.data?.items.map((item) => {
								const Icon = subjectIcon(item.name);
								return (
									<Link
										key={item.id}
										to={R.subjectDetail(item.slug)}
										className="flex flex-col items-center gap-2 rounded-container border bg-surface-default p-4 text-center hover:border-brand-default"
									>
										<Icon className="size-10 rounded-control bg-brand-subtle p-2 text-brand-strong" />
										<strong>
											{subjectLabel(item.name, item.gradeName, false)}
										</strong>
										<p className="type-small text-text-subtle">
											{item.gradeName}
											{item.publicQuizCount != null && (
												<>
													{' · '}
													<span className="font-mono tabular-nums">
														{item.publicQuizCount}
													</span>{' '}
													{localize('quizzes', 'bộ đề')}
												</>
											)}
										</p>
									</Link>
								);
							})}
						</div>
					)}
				</div>
				{quizzes.isLoading ? (
					<Skeleton className="h-48" />
				) : quizzes.isError ? (
					<LoadError mode="inline" onRetry={() => void quizzes.refetch()} />
				) : !quizzes.data?.items.length ? (
					<p>{localize('No public quizzes yet.', 'Chưa có bộ đề công khai.')}</p>
				) : (
					<div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
						{quizzes.data.items.map((q) => (
							<Link
								key={q.id}
								to={R.quizDetail(q.id)}
								className="max-lg:[&:nth-child(n+3)]:hidden flex min-w-0 items-center gap-3 overflow-hidden rounded-container border bg-surface-default p-3 hover:border-brand-default md:flex-col md:items-stretch md:gap-0 md:p-0"
							>
								<div className="relative shrink-0">
									<img
										src={cover(q.subjectName)}
										alt=""
										className="h-16 w-20 rounded-control object-cover md:h-44 md:w-full md:rounded-none"
									/>
									<p className="hidden md:block absolute top-3 left-3 max-w-[calc(100%-1.5rem)] truncate rounded-full bg-surface-default/95 px-3 py-1 type-caption text-brand-strong shadow-sm backdrop-blur-sm">
										{[q.subjectName, q.gradeName].filter(Boolean).join(' · ')}
									</p>
								</div>
								<div className="flex min-w-0 flex-1 flex-col gap-1 md:gap-3 md:p-5">
									<p className="type-caption text-brand-strong md:hidden">
										{[q.subjectName, q.gradeName].filter(Boolean).join(' · ')}
									</p>
									<h3 className="line-clamp-2 font-semibold md:type-h3">
										{q.title}
									</h3>
									{q.description && (
										<p className="hidden type-small text-text-subtle lg:line-clamp-2">
											{q.description}
										</p>
									)}
									<p className="mt-auto flex flex-wrap items-center gap-2 type-small text-text-subtle md:border-t md:pt-3">
										<span>
											<span className="font-mono tabular-nums">
												{q.questionCount}
											</span>{' '}
											{localize('questions', 'câu')}
										</span>
										{!!q.timeMinutes && (
											<span className="inline-flex items-center gap-1">
												<Clock size={14} aria-hidden="true" />
												<span className="font-mono tabular-nums">
													{q.timeMinutes}
												</span>{' '}
												{localize('min', 'phút')}
											</span>
										)}
										{q.rating > 0 && (
											<span className="ml-auto inline-flex items-center gap-1 font-mono tabular-nums">
												<Star size={14} aria-hidden="true" />
												{q.rating.toFixed(1)}
											</span>
										)}
									</p>
								</div>
							</Link>
						))}
					</div>
				)}
				<details>
					<summary className="cursor-pointer font-semibold text-brand-default">
						{M.search}
					</summary>
					<div className="mt-3 max-w-xl">
						<BrowseQuizzes onBrowse={onBrowse} />
					</div>
				</details>
			</section>
		</>
	);
}
