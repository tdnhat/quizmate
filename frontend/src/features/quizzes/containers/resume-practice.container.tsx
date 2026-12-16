import { useState } from 'react';
import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { localize } from '@/lib/language';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { Button } from '@/shared/ui/button';
import { clearPractice, readPractice } from '../utils/practice-draft.utility';

export function ResumePracticeContainer({ userId }: { userId: number }) {
	const [confirm, setConfirm] = useState(false);
	const [draft, setDraft] = useState(() => readPractice(userId));
	if (!draft || draft.userId !== userId) return null;
	return (
		<section className="flex flex-wrap items-center gap-3 rounded-2xl border border-brand-border bg-brand-subtle p-5">
			<div className="min-w-0 flex-1 basis-60">
				<h2 className="type-caption">
					{localize('Unfinished practice', 'Bài luyện tập đang làm')}
				</h2>
				<p className="type-h3 wrap-anywhere">{draft.title}</p>
				<p className="text-sm text-text-subtle">
					{localize('Question ', 'Câu ')}
					{draft.index + 1}
				</p>
			</div>
			<Button variant="ghost" onClick={() => setConfirm(true)}>
				{localize('Discard draft', 'Bỏ bản nháp')}
			</Button>
			<Button asChild>
				<Link
					to={
						APP_ROUTES.quizTake(draft.quizId) +
						'?resume=1&publishedId=' +
						draft.publishedId
					}
				>
					{localize('Continue', 'Làm tiếp')}
				</Link>
			</Button>
			<ConfirmDialog
				open={confirm}
				onOpenChange={setConfirm}
				title={localize('Discard draft?', 'Bỏ bản nháp?')}
				message={localize(
					'Your saved answers will be removed.',
					'Các câu trả lời đã lưu sẽ bị xóa.',
				)}
				confirmText={localize('Discard', 'Bỏ bản nháp')}
				cancelText={localize('Cancel', 'Hủy')}
				tone="danger"
				onConfirm={() => {
					clearPractice(userId, draft.quizId);
					setDraft(null);
				}}
			/>
		</section>
	);
}
