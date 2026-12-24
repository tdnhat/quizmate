import { QUIZ_STUDIO_MESSAGES } from '../configurations/messages.const';
import { useEffect, useRef, useState } from 'react';
import { AnswerInputView, type AnswerValue } from '@/features/quizzes';
import { Button } from '@/shared/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/shared/ui/dialog';
import { QuestionContent, QuestionMedia } from '@/shared/ui/question-content';
import type { StudioPreview } from '../mappers/studio-preview.mapper';

const M = QUIZ_STUDIO_MESSAGES.preview;

export function StudioPreviewView({
	values,
	onClose,
}: {
	values: StudioPreview;
	onClose: () => void;
}) {
	const [index, setIndex] = useState(0);
	const [responses, setResponses] = useState<Record<number, AnswerValue>>({});
	const { questions } = values;
	const question = questions[index];
	const progress = useRef<HTMLParagraphElement>(null);
	useEffect(() => {
		progress.current?.focus({ preventScroll: true });
		progress.current?.scrollIntoView?.({ block: 'nearest' });
	}, [index]);
	return (
		<Dialog
			open
			onOpenChange={(open) => {
				if (!open) onClose();
			}}
		>
			<DialogContent className="studio-workbench-overlay max-h-[90dvh] overflow-y-auto border border-[var(--studio-border-strong)] bg-[var(--studio-overlay)] shadow-[var(--studio-shadow-modal)] sm:max-w-2xl">
				<DialogTitle className="break-words pr-8">
					{M.title} — {values.title || M.untitled}
				</DialogTitle>
				<DialogDescription>{M.description}</DialogDescription>
				{question ? (
					<>
						<div key={index} className="min-w-0 space-y-4 [overflow-wrap:anywhere]">
							<p ref={progress} tabIndex={-1} role="status" className="text-sm text-text-muted">
								{M.progress(index + 1, questions.length)}
							</p>
							<QuestionContent question={question} />
							<QuestionMedia question={question} />
							<AnswerInputView
								hideEmptyMatchClear
								question={question}
								value={responses[index]}
								onChange={(value) =>
									setResponses((prev) => ({ ...prev, [index]: value }))
								}
							/>
						</div>
						<div className="flex flex-wrap justify-between gap-2 border-t border-border-default pt-4 [&_button]:min-h-11">
							<Button
								variant="secondary"
								disabled={!index}
								onClick={() => setIndex(index - 1)}
							>
								{M.previous}
							</Button>
							{index + 1 < questions.length ? (
								<Button onClick={() => setIndex(index + 1)}>{M.next}</Button>
							) : (
								<Button onClick={onClose}>{M.close}</Button>
							)}
						</div>
					</>
				) : (
					<p>{M.empty}</p>
				)}
			</DialogContent>
		</Dialog>
	);
}
