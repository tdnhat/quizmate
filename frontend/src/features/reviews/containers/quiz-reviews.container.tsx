import { localize as t } from '@/lib/language';
import { useMediaQuery } from '@/shared/hooks/use-media-query';
import { IconButton } from '@/shared/ui/icon-button';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { cn } from '@/lib/cn';
import { useSession } from '@/shared/auth/use-session';
import { FormField } from '@/shared/forms/form-field';
import { Star } from '@/shared/icons';
import { notify } from '@/shared/notify';
import { Button } from '@/shared/ui/button';

import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { FormDialog } from '@/shared/ui/form-dialog';
import { Label } from '@/shared/ui/label';
import { Pagination } from '@/shared/ui/pagination';
import { Textarea } from '@/shared/ui/textarea';
import { REVIEWS_MESSAGES } from '../configurations/messages.const';
import { type ReviewFormValues, reviewFormSchema } from '../configurations/review.schema';
import {
	useCreateReview,
	useDeleteReview,
	useQuizReviews,
	useQuizReviewSummary,
	useUpdateReview,
} from '../hooks/reviews.queries';
import type { QuizReviewResponse } from '../models/response/review.response';
import { ReviewListView } from '../views/review-list.view';
import { ReviewSummaryView } from '../views/review-summary.view';

export interface QuizReviewsContainerProps {
	quizId: number;
	canReview?: boolean;
}

type DialogState =
	| { kind: 'create' }
	| { kind: 'edit'; review: QuizReviewResponse }
	| { kind: 'delete'; review: QuizReviewResponse }
	| null;

function ReviewFormDialog({
	open,
	inline = false,
	draft,
	onDraft,
	editingReview,
	isSubmitting,
	onOpenChange,
	onSubmitValues,
}: {
	open: boolean;
	inline?: boolean;
	draft: ReviewFormValues;
	onDraft: (draft: ReviewFormValues) => void;
	editingReview: QuizReviewResponse | null;
	isSubmitting: boolean;
	onOpenChange: (open: boolean) => void;
	onSubmitValues: (values: ReviewFormValues) => Promise<void>;
}) {
	const form = useForm<ReviewFormValues>({
		resolver: zodResolver(reviewFormSchema),
		defaultValues: {
			rating: editingReview?.rating ?? draft.rating,
			comment: editingReview ? (editingReview.comment ?? '') : draft.comment,
		},
	});

	const handleSubmit = form.handleSubmit(async (values) => {
		await onSubmitValues(values);
	});

	const fields = (
		<div className="space-y-4">
			<div className="space-y-1.5">
				<Label>{REVIEWS_MESSAGES.ratingLabel}</Label>
				<Controller
					control={form.control}
					name="rating"
					render={({ field }) => (
						<div className="flex items-center gap-1.5">
							{[1, 2, 3, 4, 5].map((star) => (
								<IconButton
									key={star}
									type="button"
									disabled={isSubmitting}
									label={REVIEWS_MESSAGES.ratingOptionLabel(star)}
									aria-pressed={field.value === star}
									onClick={() => {
										field.onChange(star);
										if (!editingReview) onDraft(form.getValues());
									}}
									className={cn(
										'cursor-pointer rounded p-1 md:size-8 transition-colors',
										star <= field.value
											? 'text-warning'
											: 'text-text-muted hover:text-warning',
									)}
								>
									<Star
										className={cn(
											'h-6 w-6',
											star <= field.value && 'fill-current',
										)}
										aria-hidden="true"
									/>
								</IconButton>
							))}
						</div>
					)}
				/>
			</div>

			<FormField control={form.control} name="comment" label={REVIEWS_MESSAGES.commentLabel}>
				{(field, fieldProps) => (
					<Textarea
						{...field}
						{...fieldProps}
						onChange={(event) => {
							field.onChange(event);
							if (!editingReview) onDraft(form.getValues());
						}}
						rows={3}
						maxLength={1000}
						placeholder={REVIEWS_MESSAGES.commentPlaceholder}
						disabled={isSubmitting}
					/>
				)}
			</FormField>
		</div>
	);
	if (inline)
		return (
			<form
				className="space-y-3 rounded-container border bg-surface-default p-5"
				onSubmit={handleSubmit}
			>
				<h2 className="type-h3">{REVIEWS_MESSAGES.createReviewTitle}</h2>
				{fields}
				<div className="flex justify-end">
					<Button type="submit" loading={isSubmitting}>
						{REVIEWS_MESSAGES.submitCreate}
					</Button>
				</div>
			</form>
		);
	return (
		<FormDialog
			open={open}
			onOpenChange={onOpenChange}
			title={
				editingReview
					? REVIEWS_MESSAGES.editReviewTitle
					: REVIEWS_MESSAGES.createReviewTitle
			}
			submitText={
				editingReview ? REVIEWS_MESSAGES.submitUpdate : REVIEWS_MESSAGES.submitCreate
			}
			isSubmitting={isSubmitting}
			isDirty={form.formState.isDirty}
			onSubmit={handleSubmit}
		>
			{fields}
		</FormDialog>
	);
}

export function QuizReviewsContainer({ quizId, canReview = true }: QuizReviewsContainerProps) {
	const [page, setPage] = useState(1);
	const [version, setVersion] = useState(0);
	const [draft, setDraft] = useState<ReviewFormValues>({ rating: 5, comment: '' });
	const [dialog, setDialog] = useState<DialogState>(null);

	const { user, isAuthenticated } = useSession();
	const summaryQuery = useQuizReviewSummary(quizId);
	const reviewsQuery = useQuizReviews(quizId, page);

	const createMutation = useCreateReview(quizId);
	const updateMutation = useUpdateReview(quizId);
	const deleteMutation = useDeleteReview(quizId);

	const reviewsPage = reviewsQuery.data;
	const canWrite = isAuthenticated && canReview;
	const desktop = useMediaQuery('(min-width: 1024px)');
	const hasOwnReview = reviewsPage?.items.some((item) => item.authorId === user?.id);
	const inline = desktop && canWrite && !dialog && !hasOwnReview && !reviewsQuery.isLoading;

	const hasReviews = (summaryQuery.data?.reviewCount ?? 0) > 0;
	const emptyDescription = !isAuthenticated
		? REVIEWS_MESSAGES.emptySignInDescription
		: !canReview
			? REVIEWS_MESSAGES.emptyOwnerDescription
			: REVIEWS_MESSAGES.emptyDescription;

	return (
		<div className="grid items-start gap-5 lg:grid-cols-[minmax(16rem,1fr)_minmax(0,2fr)]">
			<aside className="flex flex-wrap items-center justify-between gap-3 rounded-container border border-border-subtle bg-surface-default p-5 lg:sticky lg:top-24 lg:block">
				{summaryQuery.isError ? (
					<Button variant="outline" onClick={() => void summaryQuery.refetch()}>
						{t('Retry', 'Thử lại')}
					</Button>
				) : summaryQuery.data && hasReviews ? (
					<ReviewSummaryView summary={summaryQuery.data} />
				) : (
					<h2 className="type-h3">{REVIEWS_MESSAGES.title}</h2>
				)}
				{canWrite && !inline && !hasOwnReview && hasReviews && (
					<Button className="md:mt-3" onClick={() => setDialog({ kind: 'create' })}>
						{REVIEWS_MESSAGES.writeReviewButton}
					</Button>
				)}
			</aside>
			<section className="min-w-0 space-y-4">
				{(inline || dialog?.kind === 'create' || dialog?.kind === 'edit') && (
					<ReviewFormDialog
						key={dialog?.kind === 'edit' ? dialog.review.id : 'new' + version}
						inline={inline}
						draft={draft}
						onDraft={setDraft}
						open
						editingReview={dialog?.kind === 'edit' ? dialog.review : null}
						isSubmitting={createMutation.isPending || updateMutation.isPending}
						onOpenChange={(open) => {
							if (!open) {
								if (dialog?.kind === 'create') setDraft({ rating: 5, comment: '' });
								setDialog(null);
							}
						}}
						onSubmitValues={async (values) => {
							try {
								const request = {
									rating: values.rating,
									comment: values.comment.trim() || null,
								};
								if (dialog?.kind === 'edit')
									await updateMutation.mutateAsync({
										reviewId: dialog.review.id,
										request,
									});
								else {
									await createMutation.mutateAsync(request);
									setDraft({ rating: 5, comment: '' });
									setVersion((n) => n + 1);
								}
								setDialog(null);
							} catch (error) {
								notify.error(error);
							}
						}}
					/>
				)}
				<ReviewListView
					reviews={reviewsPage?.items ?? []}
					currentUserId={user?.id}
					isLoading={reviewsQuery.isLoading}
					isError={reviewsQuery.isError}
					emptyDescription={emptyDescription}
					onWriteFirst={
						canWrite && !inline ? () => setDialog({ kind: 'create' }) : undefined
					}
					onRetry={() => void reviewsQuery.refetch()}
					onEdit={(review) => setDialog({ kind: 'edit', review })}
					onDelete={(review) => setDialog({ kind: 'delete', review })}
				/>

				{reviewsPage && reviewsPage.totalCount > 0 && (
					<Pagination
						page={reviewsPage.page}
						pageSize={reviewsPage.pageSize}
						totalCount={reviewsPage.totalCount}
						onPageChange={setPage}
					/>
				)}
			</section>
			{dialog?.kind === 'delete' && (
				<ConfirmDialog
					open
					onOpenChange={(open) => {
						if (!open) setDialog(null);
					}}
					title={REVIEWS_MESSAGES.deleteTitle}
					message={REVIEWS_MESSAGES.deleteMessage}
					confirmText={REVIEWS_MESSAGES.deleteConfirm}
					tone="danger"
					onConfirm={async () => {
						try {
							await deleteMutation.mutateAsync(dialog.review.id);
						} catch (error) {
							notify.error(error);
							throw error;
						}
					}}
				/>
			)}
		</div>
	);
}
