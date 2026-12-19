import { StudyMark } from '@/shared/icons/study-mark';

export function StudyBadge({ kind, children }: {
	kind: 'score' | 'streak';
	children: string;
}) {
	return (
		<span className="inline-flex max-w-full items-center gap-1.5 text-base font-semibold tabular-nums text-text-default">
			<StudyMark kind={kind} className="size-5 shrink-0 text-brand-default" />
			{children}
		</span>
	);
}
