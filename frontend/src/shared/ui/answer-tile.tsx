import { answerSurface } from './answer-styles';
import type { ReactNode } from 'react';
export function AnswerTile({
	state,
	children,
}: {
	state: keyof typeof answerSurface;
	children: ReactNode;
}) {
	return (
		<div
			className={
				'rounded-control p-3 type-small ' +
				(state === 'selected' ? 'border-2 ' : 'border ') +
				answerSurface[state]
			}
		>
			{children}
		</div>
	);
}
