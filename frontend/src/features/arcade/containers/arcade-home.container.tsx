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
import { Skeleton } from '@/shared/ui/skeleton';
import { ARCADE_MESSAGES as M } from '../configurations/messages.const';
import { useArcadeTopics } from '../hooks/arcade.queries';
import { latestTopic } from '../utils/topics';
import { rowStyles } from '../views/practice-history.view';

const byName = new Intl.Collator(undefined, { numeric: true }).compare;

export default function ArcadeHomeContainer() {
	const topics = useArcadeTopics();
	const [query, setQuery] = useState('');
	const [grade, setGrade] = useState('');
	const [subject, setSubject] = useState('');
	const [review, setReview] = useState(false);

	if (topics.isError)
		return (
			<LoadError
				mode="page"
				title={M.loadError}
				message={getApiErrorMessage(topics.error)}
				onRetry={() => void topics.refetch()}
			/>
		);

	const all = topics.data ?? [];
	const search = query.trim().toLocaleLowerCase();
	const visible = all.filter(
		(t) =>
			(!grade || t.grade === grade) &&
			(!subject || t.subject === subject) &&
			(!review || t.reviewCount > 0) &&
			t.name.toLocaleLowerCase().includes(search),
	);
	const recent = latestTopic(all);
	const grades = [...new Set(all.map((t) => t.grade))].sort(byName);
	const subjects = [...new Set(all.map((t) => t.subject))].sort(byName);
	const filtered = !!(search || grade || subject || review);

	return (
		<div className="page-reading space-y-6">
			<PageHeader
				title={M.title}
				subtitle={M.subtitle}
				actions={
					<Button variant="outline" className="min-h-11" asChild>
						<Link to={R.arcadeHistory}>
							<History aria-hidden="true" />
							{M.history}
						</Link>
					</Button>
				}
			/>
			{recent && (
				<section className="flex flex-wrap items-center justify-between gap-4 rounded-container border border-border-default bg-surface-default p-4 sm:p-5">
					<div className="min-w-0">
						<p className="type-small text-text-subtle">{M.continueEyebrow}</p>
						<h2 className="type-h2 line-clamp-2 wrap-anywhere">{recent.name}</h2>
						<p className="type-small text-text-subtle">
							{recent.subject} · {recent.grade} ·{' '}
							{M.continueReview(recent.reviewCount)}
						</p>
					</div>
					<Button size="lg" className="max-sm:w-full" asChild>
						<Link
							to={
								recent.activeSessionId
									? R.arcadeSession(recent.activeSessionId)
									: R.arcadeTopic(recent.id)
							}
						>
							{recent.activeSessionId ? M.resume : M.openTopic}
							<ChevronRight aria-hidden="true" />
						</Link>
					</Button>
				</section>
			)}
			<section className="space-y-4">
				<div className="flex flex-wrap items-center justify-between gap-2">
					<h2 className="type-h2">{M.browse}</h2>
					<Button
						variant="outline"
						className="min-h-11"
						aria-pressed={review}
						onClick={() => setReview(!review)}
					>
						{M.needsReview}
					</Button>
				</div>
				<div className="grid grid-cols-2 gap-2 sm:flex">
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
								{g}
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
								{s}
							</SelectOption>
						))}
					</SelectField>
				</div>
				{!topics.data ? (
					<Skeleton className="h-56" />
				) : visible.length ? (
					<ul className="rounded-container border border-border-default bg-surface-default">
						{visible.map((t) => (
							<li key={t.id}>
								<Link to={R.arcadeTopic(t.id)} className={rowStyles}>
									<BookOpen
										className="hidden size-5 text-text-subtle sm:block"
										aria-hidden="true"
									/>
									<span className="min-w-0 flex-1 space-y-1">
										<span className="type-small block truncate text-text-subtle">
											{t.subject} · {t.grade}
										</span>
										<strong className="type-h3 line-clamp-2 wrap-anywhere">
											{t.name}
										</strong>
										<span className="type-small block">
											{M.challenges(t.challengeCount)} ·{' '}
											{M.toReview(t.reviewCount)}
										</span>
									</span>
									<ChevronRight
										className="size-5 text-brand-default"
										aria-hidden="true"
									/>
								</Link>
							</li>
						))}
					</ul>
				) : filtered ? (
					<EmptyState
						variant="no-results"
						title={M.noResults}
						description={M.noResultsDescription}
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
		</div>
	);
}
