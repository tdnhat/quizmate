import { useState } from 'react';
import { BookOpen, ChevronRight } from '@/shared/icons';
import { Button } from '@/shared/ui/button';
import { PageHeader } from '@/shared/ui/page-header';
import { SearchBox } from '@/shared/ui/search-box';
import { ThemeModeControl } from '@/shared/ui/theme-mode-control';
import { topics } from '../fixtures/topics';
import type { Topic } from '../../../models/challenge.model';
import type { Progress, Summary } from '../utils/practice';

const row =
	'flex w-full min-h-14 items-center justify-between gap-3 border-b border-border-default p-4 text-left hover:bg-surface-muted';

export function History({ entries, open }: { entries: Summary[]; open: (entry: Summary) => void }) {
	return (
		<section className="space-y-3">
			<h2 className="type-h2">Practice history</h2>
			{entries.length === 0 ? (
				<p className="text-text-subtle">Finish a session to see it here.</p>
			) : (
				<div className="rounded-container border border-border-default bg-surface-default">
					{entries.map((entry, i) => (
						<button type="button" key={i} className={row} onClick={() => open(entry)}>
							<span className="min-w-0 flex-1 wrap-anywhere">
								<strong>{entry.topic}</strong>
								<time
									className="type-small block text-text-subtle"
									dateTime={entry.date}
								>
									{new Date(entry.date).toLocaleString()}
								</time>
							</span>
							<span className="type-numeric">
								{entry.first.filter((a) => a.correct).length}/{entry.first.length}{' '}
								correct
							</span>
							<ChevronRight className="size-5" aria-hidden="true" />
						</button>
					))}
				</div>
			)}
		</section>
	);
}

export function Catalogue({
	progress,
	open,
}: {
	progress: Progress;
	open: (topic: Topic) => void;
}) {
	const [query, setQuery] = useState('');
	const [subject, setSubject] = useState('');
	const [grade, setGrade] = useState('');
	const [review, setReview] = useState(false);
	const due = (topic: Topic) =>
		topic.challenges.filter((c) => progress.review.includes(c.id)).length;
	const visible = topics.filter(
		(t) =>
			(!subject || subject === t.subject) &&
			(!grade || grade === String(t.grade)) &&
			(!review || due(t) > 0) &&
			t.name.toLowerCase().includes(query.trim().toLowerCase()),
	);
	const recent = topics.find((t) => t.name === progress.history[0]?.topic);
	const filter =
		'min-h-11 rounded-control border border-border-control bg-surface-default px-3 text-sm';
	return (
		<>
			<PageHeader
				title="Arcade"
				eyebrow="Practice prototype"
				subtitle="Pick a topic for a short mix of activities. Take as much time as you need."
				actions={<ThemeModeControl isCompact />}
			/>
			{recent && (
				<section className="flex flex-wrap items-center justify-between gap-4 rounded-container border border-border-default bg-surface-default p-5">
					<div>
						<p className="type-small text-text-subtle">Last practiced</p>
						<h2 className="type-h2">{recent.name}</h2>
					</div>
					<Button size="lg" onClick={() => open(recent)}>
						Continue practicing <ChevronRight aria-hidden="true" />
					</Button>
				</section>
			)}
			<section className="space-y-4">
				<div className="flex flex-wrap items-center justify-between gap-2">
					<h2 className="type-h2">Browse topics</h2>
					<Button
						variant="outline"
						className="min-h-11"
						aria-pressed={review}
						onClick={() => setReview(!review)}
					>
						{review ? 'Show all topics' : 'Review mistakes'} ({progress.review.length})
					</Button>
				</div>
				<div className="flex flex-wrap gap-2">
					<SearchBox
						className="min-w-0 basis-full sm:flex-1 [&_input]:min-h-11 [&_button]:size-11"
						value={query}
						onChange={setQuery}
						ariaLabel="Search topics"
						placeholder="Search topics"
						debounceMs={0}
					/>
					<select
						aria-label="Grade"
						className={filter}
						value={grade}
						onChange={(e) => setGrade(e.target.value)}
					>
						<option value="">All grades</option>
						{[...new Set(topics.map((t) => t.grade))].sort().map((n) => (
							<option key={n} value={n}>
								Grade {n}
							</option>
						))}
					</select>
					<select
						aria-label="Subject"
						className={filter}
						value={subject}
						onChange={(e) => setSubject(e.target.value)}
					>
						<option value="">All subjects</option>
						{[...new Set(topics.map((t) => t.subject))].map((s) => (
							<option key={s}>{s}</option>
						))}
					</select>
				</div>
				<div className="rounded-container border border-border-default bg-surface-default">
					{visible.map((topic) => {
						const last = progress.history.find((entry) => entry.topic === topic.name);
						return (
							<button
								type="button"
								className={row}
								key={topic.name}
								onClick={() => open(topic)}
							>
								<BookOpen
									className="hidden size-5 text-text-subtle sm:block"
									aria-hidden="true"
								/>
								<span className="min-w-0 flex-1 space-y-1">
									<span className="type-small block text-text-subtle">
										{topic.subject} · Grade {topic.grade}
									</span>
									<strong className="type-h3 block">{topic.name}</strong>
									<span className="type-small block">
										{topic.challenges.length} challenges · {due(topic)} to
										review
									</span>
									{last && (
										<span className="type-small block text-text-subtle">
											Last session ·{' '}
											{last.first.filter((a) => a.correct).length}/
											{last.first.length} correct
										</span>
									)}
								</span>
								<ChevronRight
									className="size-5 text-brand-default"
									aria-hidden="true"
								/>
							</button>
						);
					})}
					{!visible.length && (
						<p role="status" className="bg-notebook-grid p-8 text-center">
							{review && !progress.review.length
								? 'Nothing to review yet. Practice a topic to get started.'
								: 'No matching topics. Try another search or filter.'}
						</p>
					)}
				</div>
			</section>
		</>
	);
}
