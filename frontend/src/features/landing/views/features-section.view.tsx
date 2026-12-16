import { useState } from 'react';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { SelectField, SelectOption } from '@/shared/ui/select-field';
import { QuestionContent } from '@/shared/ui/question-content';
import { LANDING_MESSAGES as M } from '../configurations/messages.const';
import { LiveSessionPreview } from './live-session-preview.view';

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
				<Button type="submit" className="min-h-11">
					{M.browse}
				</Button>
			</div>
		</form>
	);
}

function DraftExample() {
	return (
		<div className="space-y-4">
			<p className="text-sm font-semibold text-brand-default">{M.exampleDraft}</p>
			<div className="text-lg font-semibold">
				<QuestionContent question={{ text: M.prompt, contentFormat: 'PlainText' }} />
			</div>
			<details className="border-t border-border-default">
				<summary className="min-h-11 cursor-pointer py-3 font-medium">
					{M.explanation}
				</summary>
				<p className="text-text-subtle">{M.answer}</p>
			</details>
		</div>
	);
}

export function FeaturesSectionView({ onBrowse }: FeaturesSectionProps) {
	const rows = [
		{ title: M.liveTitle, description: M.liveDescription, example: <LiveSessionPreview /> },
		{
			title: M.browseTitle,
			description: M.browseDescription,
			example: <BrowseQuizzes onBrowse={onBrowse} />,
		},
		{ title: M.aiTitle, description: M.aiDescription, example: <DraftExample /> },
	];
	return (
		<section
			id="features"
			tabIndex={-1}
			aria-labelledby="features-title"
			className="mx-auto max-w-6xl px-4 py-12 sm:px-8 lg:py-16"
		>
			<h2 id="features-title" className="text-3xl font-bold tracking-tight sm:text-4xl">
				{M.featuresTitle}
			</h2>
			<p className="mt-3 mb-8 text-lg text-text-subtle">{M.featuresDescription}</p>
			{rows.map(({ title, description, example }, index) => (
				<article
					key={title}
					className="grid items-center gap-6 border-t border-border-default py-8 md:grid-cols-2 md:gap-12 lg:py-12"
				>
					<div className="max-w-md">
						<span
							aria-hidden="true"
							className="font-mono text-sm font-semibold text-brand-default"
						>
							{String(index + 1).padStart(2, '0')}
						</span>
						<h3 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
							{title}
						</h3>
						<p className="mt-3 text-base leading-relaxed text-text-subtle">
							{description}
						</p>
					</div>
					<div className="min-w-0 rounded-xl border border-border-default bg-surface-subtle p-5 sm:p-7">
						{example}
					</div>
				</article>
			))}
		</section>
	);
}
