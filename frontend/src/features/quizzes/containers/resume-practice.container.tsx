import { Kiu } from '@/shared/brand/kiu';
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
	const saved = Object.keys(draft.answers).length;
	const total = draft.questionCount;
	return (
		<section className="flex min-w-0 flex-wrap items-center gap-3 rounded-2xl border border-border-default bg-surface p-5">
			<div className="flex w-full items-center gap-4">
				<div className="hidden rounded-container bg-brand-subtle p-3 sm:block">
					<Kiu pose={1} className="w-24" />
				</div>
				<div className="min-w-0 flex-1">
					<h2 className="mb-2 inline-block rounded-full bg-brand-subtle px-3 py-1 text-xs font-semibold text-brand-on-subtle">
						{localize('Unfinished practice', 'Bài luyện tập đang làm')}
					</h2>
					<p className="type-h3 wrap-anywhere">{draft.title}</p>
					<p className="text-sm text-text-subtle">
						{localize('Question ', 'Câu ')}
						{draft.index + 1} · {saved}
						{total ? ` / ${total}` : null}
						{localize(' saved answers', ' câu đã lưu')}
					</p>
					{total && saved <= total && (
						<progress
							className="mt-2 h-2 w-full accent-brand-strong"
							value={saved}
							max={total}
							aria-label={localize('Saved answers', 'Số câu đã lưu')}
						/>
					)}
				</div>
			</div>
			<Button variant="outline" size="sm" onClick={() => setConfirm(true)}>
				{localize('Discard draft', 'Bỏ bản nháp')}
			</Button>
			<Button asChild className="ms-auto min-h-11 rounded-full px-6">
				<Link
					to={
						APP_ROUTES.quizTake(draft.quizId) +
						'?resume=1&publishedId=' +
						draft.publishedId
					}
				>
					{localize('Continue', 'Tiếp tục làm bài')}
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
