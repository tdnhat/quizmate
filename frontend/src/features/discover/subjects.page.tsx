import * as React from 'react';
import { Compass } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { TopbarSearchInput, TopbarSlot } from '@/layouts/topbar-context';
import { Button, Card, EmptyState, FilterChip, LoadError, Select, Skeleton } from '@/shared/ui';
import { subjectCover } from './components/subject-cover';
import { useSubjectsQuery } from './discover.api';

const EDUCATION_STAGE_LABELS: Record<string, string> = {
	Primary: 'Tiểu học',
	LowerSecondary: 'THCS',
	UpperSecondary: 'THPT',
	Secondary: 'Trung học',
	HigherEd: 'Đại học',
	HigherEducation: 'Đại học',
	General: 'Tổng hợp',
};

function formatStageLabel(stage: string): string {
	return EDUCATION_STAGE_LABELS[stage] ?? stage;
}

export default function SubjectsPage() {
	const [searchParams, setSearchParams] = useSearchParams();
	const q = searchParams.get('q') ?? '';
	const grade = searchParams.get('grade') ?? '';
	const stage = searchParams.get('stage') ?? '';
	const { data, isLoading, isError, refetch } = useSubjectsQuery(q);

	const updateParam = React.useCallback(
		(key: string, next: string) => {
			setSearchParams(
				(prev) => {
					const updated = new URLSearchParams(prev);
					if (next) updated.set(key, next);
					else updated.delete(key);
					return updated;
				},
				{ replace: true },
			);
		},
		[setSearchParams],
	);

	const handleSearchChange = React.useCallback(
		(next: string) => updateParam('q', next),
		[updateParam],
	);

	const allItems = React.useMemo(() => data?.items ?? [], [data?.items]);
	const stages = React.useMemo(
		() =>
			Array.from(
				new Set(allItems.map((item) => item.educationStage?.trim()).filter((s): s is string => Boolean(s))),
			),
		[allItems],
	);
	const grades = React.useMemo(
		() =>
			Array.from(
				new Set(allItems.map((item) => item.gradeName?.trim()).filter((g): g is string => Boolean(g))),
			),
		[allItems],
	);
	const visibleItems = allItems.filter((item) => {
		if (stage && item.educationStage?.trim() !== stage) return false;
		if (grade && item.gradeName?.trim() !== grade) return false;
		return true;
	});

	const topbarLeft = React.useMemo(
		() => (
			<TopbarSearchInput
				value={q}
				onChange={handleSearchChange}
				placeholder="Tìm môn học hoặc chủ đề..."
				ariaLabel="Tìm môn học hoặc chủ đề"
			/>
		),
		[q, handleSearchChange],
	);

	const topbarRight = React.useMemo(
		() => (
			<Button asChild variant="secondary" size="sm">
				<Link to={APP_ROUTES.quizzesAll}>
					<Compass className="size-4" aria-hidden="true" />
					<span className="hidden sm:inline">Tất cả bộ đề</span>
				</Link>
			</Button>
		),
		[],
	);

	return (
		<div className="space-y-5 sm:space-y-6">
			<TopbarSlot left={topbarLeft} right={topbarRight} />

			{/* Mobile search (desktop/tablet uses TopbarSearchInput) */}
			<div className="md:hidden">
				<TopbarSearchInput
					value={q}
					onChange={handleSearchChange}
					placeholder="Tìm môn học hoặc chủ đề..."
					ariaLabel="Tìm môn học hoặc chủ đề"
					className="max-w-none"
				/>
			</div>

			{/* Header row matching Stitch 02.04 */}
			<div className="flex flex-wrap items-end justify-between gap-4">
				<div className="min-w-0">
					<h1 className="type-h1 text-text-default">Danh mục môn học</h1>
					<p className="mt-1 text-type-small text-text-subtle">
						Chọn môn học để luyện tập theo từng chủ đề trọng tâm.
					</p>
				</div>
				{grades.length >= 2 && (
					<Select
						aria-label="Khối lớp"
						value={grade}
						onChange={(e) => updateParam('grade', e.target.value)}
						className="h-9 min-h-[36px] w-auto min-w-[168px] py-0 text-type-caption"
					>
						<option value="">Tất cả khối</option>
						{grades.map((g) => (
							<option key={g} value={g}>
								{g}
							</option>
						))}
					</Select>
				)}
			</div>

			{/* Real education stage filter chips matching Stitch 02.04 pill bar (no scrollbar overflow) */}
			{stages.length >= 2 && (
				<div className="flex flex-wrap gap-2">
					<FilterChip selected={!stage} onClick={() => updateParam('stage', '')}>
						Tất cả môn ({allItems.length})
					</FilterChip>
					{stages.map((s) => (
						<FilterChip key={s} selected={stage === s} onClick={() => updateParam('stage', s)}>
							{formatStageLabel(s)}
						</FilterChip>
					))}
				</div>
			)}

			{isLoading ? (
				<div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
					{Array.from({ length: 6 }).map((_, idx) => (
						<Skeleton key={idx} className="h-44 w-full rounded-container sm:h-60" />
					))}
				</div>
			) : isError ? (
				<LoadError kind="network" onRetry={() => void refetch()} />
			) : visibleItems.length > 0 ? (
				<div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
					{visibleItems.map((subject) => {
						const quizCount = subject.publicQuizCount ?? subject.quizCount;
						const metaParts: string[] = [];
						if (subject.topicCount != null && subject.topicCount > 0) {
							metaParts.push(`${subject.topicCount} chủ đề`);
						}
						if (quizCount != null) {
							metaParts.push(`${quizCount} bộ đề`);
						}
						return (
							<Link
								key={subject.id}
								to={APP_ROUTES.subjectDetail(subject.slug)}
								className="group block h-full rounded-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
							>
								<Card variant="interactive" padding="none" className="flex h-full flex-col overflow-hidden">
									<div className="relative h-24 w-full shrink-0 overflow-hidden bg-brand-subtle sm:h-36">
										<img
											alt=""
											loading="lazy"
											src={subjectCover(subject.name)}
											className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
										/>
										{subject.gradeName && (
											<span className="absolute left-2.5 top-2.5 rounded-full bg-surface-default/95 px-2.5 py-0.5 text-[11px] font-semibold text-brand-strong sm:left-3 sm:top-3">
												{subject.gradeName}
											</span>
										)}
									</div>
									<div className="flex min-w-0 flex-1 flex-col gap-1.5 p-3 sm:gap-2 sm:p-5">
										<h2 className="line-clamp-2 font-display text-sm font-bold text-text-default sm:text-type-h3">
											{subject.name}
										</h2>
										{subject.description && (
											<p className="hidden text-type-small text-text-subtle clamp-vi sm:line-clamp-2">
												{subject.description}
											</p>
										)}
										{metaParts.length > 0 && (
											<p className="mt-auto pt-1 type-caption type-numeric font-medium text-text-muted sm:border-t sm:border-border-subtle sm:pt-3">
												{metaParts.join(' · ')}
											</p>
										)}
									</div>
								</Card>
							</Link>
						);
					})}
				</div>
			) : (
				<EmptyState
					variant={q || grade || stage ? 'no-results' : 'no-data'}
					title={q || grade || stage ? 'Không tìm thấy môn học phù hợp' : 'Chưa có môn học nào'}
					description={
						q || grade || stage
							? 'Hãy thử đổi từ khóa tìm kiếm hoặc bỏ bộ lọc.'
							: 'Danh mục môn học sẽ sớm được cập nhật.'
					}
					action={
						q || grade || stage ? (
							<Button variant="secondary" onClick={() => setSearchParams({}, { replace: true })}>
								Xóa bộ lọc
							</Button>
						) : undefined
					}
				/>
			)}
		</div>
	);
}
