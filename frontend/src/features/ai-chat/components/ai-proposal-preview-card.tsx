import { Check, X } from 'lucide-react';
import { localize } from '@/lib/language';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import type { AiProposalPayload, AiProposalStatus } from '../models/ai-chat.types';

export interface AiProposalPreviewCardProps {
	proposal: AiProposalPayload;
	status: AiProposalStatus;
	busy?: boolean;
	onApply: () => void;
	onDismiss: () => void;
}

export function AiProposalPreviewCard({
	proposal,
	status,
	busy = false,
	onApply,
	onDismiss,
}: AiProposalPreviewCardProps) {
	const isPending = status === 'Pending';

	return (
		<div className="mt-2 rounded-lg border border-border-default bg-surface-default p-3 text-sm shadow-xs">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<div className="flex items-center gap-2">
					<span className="font-semibold text-text-primary">
						{localize(
							`${proposal.questions.length} proposed question(s)`,
							`${proposal.questions.length} câu hỏi đề xuất`,
						)}
					</span>
					<Badge
						variant={
							status === 'Applied'
								? 'default'
								: status === 'Dismissed'
									? 'secondary'
									: 'outline'
						}
					>
						{status === 'Applied'
							? localize('Applied', 'Đã áp dụng')
							: status === 'Dismissed'
								? localize('Dismissed', 'Đã bỏ qua')
								: localize('Pending review', 'Chờ duyệt')}
					</Badge>
				</div>
				{proposal.missingQuestionCount ? (
					<span className="text-xs text-warning">
						{localize(
							`${proposal.missingQuestionCount} question(s) omitted after validation`,
							`${proposal.missingQuestionCount} câu không hợp lệ đã bị loại`,
						)}
					</span>
				) : null}
			</div>

			<ol className="mt-3 space-y-2.5">
				{proposal.questions.map((question, index) => (
					<li
						key={`${index}-${question.text.slice(0, 24)}`}
						className="rounded-md border border-border-subtle bg-surface-subtle p-2.5"
					>
						<div className="flex flex-wrap items-center gap-1.5 text-xs text-text-secondary">
							<span className="font-medium text-text-primary">#{index + 1}</span>
							<span>{question.questionType}</span>
							<span>·</span>
							<span>{question.cognitiveLevel}</span>
							<span>·</span>
							<span>{question.points} pt</span>
						</div>
						<p className="mt-1 font-medium text-text-primary">{question.text}</p>
						<ul className="mt-1.5 space-y-1 text-xs">
							{question.answers.map((answer, answerIndex) => (
								<li
									key={`${answerIndex}-${answer.text.slice(0, 16)}`}
									className={
										answer.isCorrect
											? 'font-medium text-success-foreground'
											: 'text-text-secondary'
									}
								>
									{answer.isCorrect ? '✓ ' : '• '}
									{answer.text}
									{answer.matchText ? ` → ${answer.matchText}` : ''}
									{answer.orderIndex != null
										? ` (#${answer.orderIndex + 1})`
										: ''}
								</li>
							))}
						</ul>
						{question.explanation ? (
							<p className="mt-1.5 text-xs italic text-text-secondary">
								{localize('Explanation:', 'Giải thích:')} {question.explanation}
							</p>
						) : null}
					</li>
				))}
			</ol>

			{isPending ? (
				<div className="mt-3 flex flex-wrap items-center justify-end gap-2">
					<Button
						type="button"
						variant="outline"
						size="sm"
						disabled={busy}
						onClick={onDismiss}
					>
						<X aria-hidden="true" className="h-4 w-4" />
						{localize('Dismiss', 'Bỏ qua')}
					</Button>
					<Button type="button" size="sm" disabled={busy} onClick={onApply}>
						<Check aria-hidden="true" className="h-4 w-4" />
						{localize('Apply to draft', 'Áp dụng vào nháp')}
					</Button>
				</div>
			) : null}
		</div>
	);
}
