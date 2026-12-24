import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { APP_ROUTES } from '@/config/app-routes';
import { useArchiveQuiz, useDeleteQuiz, LIBRARY_MESSAGES } from '@/features/library';
import { Button } from '@/shared/ui/button';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { getApiErrorMessage } from '@/shared/api/api-error';

import { quizzesKeys } from '../hooks/quizzes.keys';
import type { QuizSummaryResponse } from '../models/response/quiz.response';
import { localize } from '@/lib/language';
export function QuizActions({ item }: { item: QuizSummaryResponse }) {
	const [action, setAction] = useState<'archive' | 'delete'>();
	const archive = useArchiveQuiz();
	const remove = useDeleteQuiz();
	const client = useQueryClient();
	const deleting = action === 'delete';
	const mutation = deleting ? remove : archive;
	const copy = deleting ? LIBRARY_MESSAGES.deleteDialog : LIBRARY_MESSAGES.archiveDialog;
	return (
		<div className="relative flex flex-wrap gap-2 max-sm:[&>button]:flex-1">
			<Button asChild variant="outline" size="sm" className="hidden lg:inline-flex">
				<Link to={APP_ROUTES.quizDetail(item.id)}>{localize('View', 'Xem')}</Link>
			</Button>
			{item.status !== 'Archived' && (
				<Button variant="outline" size="sm" onClick={() => setAction('archive')}>
					{localize('Archive', 'Lưu trữ')}
				</Button>
			)}
			<Button
				variant="outline"
				size="sm"
				className="text-danger"
				onClick={() => setAction('delete')}
			>
				{localize('Delete', 'Xóa')}
			</Button>
			{action && (
				<ConfirmDialog
					open
					onOpenChange={(open) => {
						if (!open) {
							mutation.reset();
							setAction(undefined);
						}
					}}
					title={copy.title}
					message={copy.message(item.title)}
					confirmText={copy.confirmButton}
					tone={deleting ? 'danger' : 'default'}
					errorMessage={mutation.error ? getApiErrorMessage(mutation.error) : undefined}
					onConfirm={async () => {
						if (deleting) await remove.mutateAsync({ id: item.id, title: item.title });
						else await archive.mutateAsync(item.id);
						await client.invalidateQueries({ queryKey: quizzesKeys.lists() });
					}}
				/>
			)}
		</div>
	);
}
