import { localize } from '@/lib/language';
import { Kiu } from '@/shared/brand/kiu';
import { subjectLabel, gradeLabel } from '@/features/curriculum';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { APP_ROUTES as R } from '@/config/app-routes';
import { getApiErrorMessage } from '@/shared/api/api-error';
import { BookOpen, ChevronRight, History } from '@/shared/icons';
import { Button } from '@/shared/ui/button';
import { EmptyState } from '@/shared/ui/empty-state';
import { LoadError } from '@/shared/ui/load-error';
import { PageHeader } from '@/shared/ui/page-header';
import { SearchBox } from '@/shared/ui/search-box';
import { SelectField, SelectOption } from '@/shared/ui/select-field';
import { StatusBadge } from '@/shared/ui/status-badge';
import { Skeleton } from '@/shared/ui/skeleton';
import { ARCADE_MESSAGES as M } from '../configurations/messages.const';
import { useArcadeTopics } from '../hooks/arcade.queries';
import { TreasureCover } from '../views/treasure-cover.view';
import { latestTopic } from '../utils/topics';

const byName = new Intl.Collator(undefined, { numeric: true }).compare;

export default function ArcadeHomeContainer() {
	const topics = useArcadeTopics();
	const [query, setQuery] = useState('');
	const [grade, setGrade] = useState('');
	const [subject, setSubject] = useState('');
	const [review, setReview] = useState(false);

	const all = topics.data ?? [];
	const search = query.trim().toLocaleLowerCase();
	const visible = all.filter(
		(t) =>
			(!grade || t.grade === grade) &&
			(!subject || t.subject === subject) &&
			(!review || t.reviewCount > 0) &&
			t.name.toLocaleLowerCase().includes(search),
	);
	const active = visible.filter((t) => t.activeSessionId);
	const recent = latestTopic(active);
	const ordered = [
		...(recent ? [recent] : []),
		...active.filter((t) => t.id !== recent?.id),
		...visible.filter((t) => !t.activeSessionId && t.reviewCount),
		...visible.filter((t) => !t.activeSessionId && !t.reviewCount),
	];
	const caughtUp = review && !all.some((t) => t.reviewCount);
	const grades = [...new Set(all.map((t) => t.grade))].sort(byName);
	const subjects = [...new Set(all.map((t) => t.subject))].sort(byName);
	const filtered = !!(search || grade || subject || review);

	return (
		<div className="page-data space-y-4 sm:space-y-6">
			<PageHeader
				icon={<Kiu pose={12} className="w-14 shrink-0 sm:w-20" />}
				title={M.title}
				subtitle={<span className="max-sm:sr-only">{M.subtitle}</span>}
			/>
			<div className="grid items-stretch gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(15rem,1fr)]">
				<TreasureCover />
				{topics.data && !topics.isError && (
					<dl className="grid gap-3 rounded-container border border-brand-border bg-brand-subtle p-5">
						{[
							[localize('Topics', 'Chủ đề'), all.length],
							[
								localize('In progress', 'Đang luyện'),
								all.filter((topic) => topic.activeSessionId).length,
							],
							[
								localize('To review', 'Cần ôn lại'),
								all.reduce((n, topic) => n + topic.reviewCount, 0),
							],
						].map(([label, value]) => (
							<div key={label} className="flex items-center justify-between gap-3">
								<dt>{label}</dt>
								<dd className="text-2xl font-bold tabular-nums text-brand-strong">
									{value}
								</dd>
							</div>
						))}
					</dl>
				)}
			</div>
			<div className="flex flex-wrap items-center justify-between gap-2">
				<h2 className="type-h2">{M.browse}</h2>
				<Button variant="secondary" className="min-h-11" asChild>
					<Link to={R.arcadeHistory}>
						<History aria-hidden="true" />
						{M.history}
					</Link>
				</Button>
			</div>
			{topics.isError ? (
				<LoadError
					mode="page"
					title={M.loadError}
					message={getApiErrorMessage(topics.error)}
					onRetry={() => void topics.refetch()}
				/>
			) : (
				<section className="space-y-4">
					<div className="grid grid-cols-2 gap-3 rounded-container border border-border-default bg-surface p-4 lg:flex">
						<SearchBox
							className="col-span-2 min-w-0 sm:flex-1 [&_button]:size-11 [&_input]:min-h-11"
							value={query}
							onChange={setQuery}
							ariaLabel={M.search}
							placeholder={M.search}
							debounceMs={0}
						/>
						<SelectField
							aria-label={M.gradeFilter}
							className="min-h-11 min-w-0 sm:w-44"
							value={grade}
							onChange={setGrade}
						>
							<SelectOption value="">{M.allGrades}</SelectOption>
							{grades.map((g) => (
								<SelectOption key={g} value={g}>
									{gradeLabel(g)}
								</SelectOption>
							))}
						</SelectField>
						<SelectField
							aria-label={M.subjectFilter}
							className="min-h-11 min-w-0 sm:w-44"
							value={subject}
							onChange={setSubject}
						>
							<SelectOption value="">{M.allSubjects}</SelectOption>
							{subjects.map((s) => (
								<SelectOption key={s} value={s}>
									{subjectLabel(s)}
								</SelectOption>
							))}
						</SelectField>
						<Button
							variant="outline"
							className="col-span-2 min-h-11"
							aria-pressed={review}
							onClick={() => setReview(!review)}
						>
							{M.needsReview}
						</Button>
					</div>
					{!topics.data ? (
						<Skeleton className="h-56" />
					) : visible.length ? (
						<ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
							{ordered.map((t) => (
								<li
									key={t.id}
									className="flex min-w-0 flex-col rounded-container border border-border-default bg-surface-default"
								>
									<Link
										to={R.arcadeTopic(t.id)}
										className="flex flex-1 items-start gap-3 rounded-container p-4 hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-focus-ring sm:p-5"
									>
										<span className="hidden rounded-control bg-brand-subtle sm:block p-2 text-brand-on-subtle">
											<BookOpen className="size-5" aria-hidden="true" />
										</span>
										<span className="min-w-0 flex-1 space-y-1">
											<strong className="type-h3 block wrap-anywhere">
												{t.name}
											</strong>
											<span className="type-small block wrap-anywhere text-text-subtle">
												{subjectLabel(t.subject, t.grade) ||
													gradeLabel(t.grade)}
											</span>
											<span className="flex flex-wrap items-center gap-2 pt-2">
												<span className="type-small">
													{M.challenges(t.challengeCount)}
												</span>
												{t.reviewCount > 0 && (
													<StatusBadge tone="warning">
														{M.toReview(t.reviewCount)}
													</StatusBadge>
												)}
												{t.activeSessionId && (
													<StatusBadge tone="info">
														{M.inProgress}
													</StatusBadge>
												)}
											</span>
										</span>
										<ChevronRight
											className="size-5 shrink-0 text-brand-default"
											aria-hidden="true"
										/>
									</Link>
									{t.activeSessionId && (
										<div className="px-4 pb-4 sm:px-5">
											<Button
												size="lg"
												className="w-full scroll-mb-24"
												variant={
													recent?.id === t.id ? 'default' : 'outline'
												}
												asChild
											>
												<Link
													to={R.arcadeSession(t.activeSessionId)}
													aria-label={`${M.resume} · ${t.name}`}
												>
													{M.resume}
													<ChevronRight aria-hidden="true" />
												</Link>
											</Button>
										</div>
									)}
								</li>
							))}
						</ul>
					) : filtered && all.length > 0 ? (
						<EmptyState
							variant="no-results"
							title={caughtUp ? M.caughtUp : M.noResults}
							description={caughtUp ? M.caughtUpDescription : M.noResultsDescription}
							onClearFilters={() => {
								setQuery('');
								setGrade('');
								setSubject('');
								setReview(false);
							}}
						/>
					) : (
						<EmptyState
							variant="none-yet"
							title={M.emptyTitle}
							description={M.emptyDescription}
						/>
					)}
				</section>
			)}
		</div>
	);
}
