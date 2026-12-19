import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { StudyMark } from '@/shared/icons/study-mark';
import { verdictStyles } from './answer-styles';

export function AnswerFeedbackBanner({ verdict, title, children, heading = false }: {
	verdict: keyof typeof verdictStyles;
	title: string;
	children?: ReactNode;
	heading?: boolean;
}) {
	const Title = heading ? 'h2' : 'p';
	return (
		<div role={heading ? undefined : 'status'} className={cn(
			'space-y-2 rounded-container border p-4 wrap-anywhere',
			verdictStyles[verdict],
		)}>
			<Title className="flex items-center gap-2 font-display text-lg font-extrabold">
				<StudyMark kind={verdict} className="size-6 shrink-0" />
				{title}
			</Title>
			{children}
		</div>
	);
}
