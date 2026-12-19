import { IconButton } from '@/shared/ui/icon-button';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { cn } from '@/lib/cn';
import { useSession } from '@/shared/auth/use-session';
import { FormField } from '@/shared/forms/form-field';
import { MessageSquare, Star } from '@/shared/icons';
import { notify } from '@/shared/notify';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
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
	editingReview,
	isSubmitting,
	onOpenChange,
	onSubmitValues,
}: {
	open: boolean;
	editingReview: QuizReviewResponse | null;
	isSubmitting: boolean;
	onOpenChange: (open: boolean) => void;
	onSubmitValues: (values: ReviewFormValues) => Promise<void>;
}) {
	const form = useForm<ReviewFormValues>({
		resolver: zodResolver(reviewFormSchema),
		defaultValues: {
			rating: editingReview?.rating ?? 5,
			comment: editingReview?.comment ?? '',
		},
	});

	const handleSubmit = form.handleSubmit(async (values) => {
		await onSubmitValues(values);
	});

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
										onClick={() => field.onChange(star)}
										className={cn(
											'cursor-pointer rounded p-1 md:size-8 transition-colors',
											star <= field.value
												? 'text-brand-on-subtle'
												: 'text-text-muted hover:text-brand-on-subtle',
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

				<FormField
					control={form.control}
					name="comment"
					label={REVIEWS_MESSAGES.commentLabel}
				>
					{(field, fieldProps) => (
						<Textarea
							{...field}
							{...fieldProps}
							rows={4}
							maxLength={1000}
							placeholder={REVIEWS_MESSAGES.commentPlaceholder}
							disabled={isSubmitting}
						/>
					)}
				</FormField>
			</div>
		</FormDialog>
	);
}

export function QuizReviewsContainer({ quizId, canReview = true }: QuizReviewsContainerProps) {
	const [page, setPage] = useState(1);
	const [dialog, setDialog] = useState<DialogState>(null);

	const { user, isAuthenticated } = useSession();
	const summaryQuery = useQuizReviewSummary(quizId);
	const reviewsQuery = useQuizReviews(quizId, page);

	const createMutation = useCreateReview(quizId);
	const updateMutation = useUpdateReview(quizId);
	const deleteMutation = useDeleteReview(quizId);

	const reviewsPage = reviewsQuery.data;
	const canWrite = isAuthenticated && canReview;
	const hasReviews = (summaryQuery.data?.reviewCount ?? 0) > 0;
	const emptyDescription = !isAuthenticated
		? REVIEWS_MESSAGES.emptySignInDescription
		: !canReview
			? REVIEWS_MESSAGES.emptyOwnerDescription
			: REVIEWS_MESSAGES.emptyDescription;

	return (
		<Card className="border-border-default bg-surface">
			<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
				<div className="flex items-center gap-2">
					<MessageSquare className="h-5 w-5 text-brand" aria-hidden="true" />
					<CardTitle className="text-lg text-text-primary">
						{REVIEWS_MESSAGES.title}
					</CardTitle>
				</div>

				{canWrite && hasReviews && (
					<Button
						type="button"
						size="sm"
						variant="outline"
						onClick={() => setDialog({ kind: 'create' })}
					>
						{REVIEWS_MESSAGES.writeReviewButton}
					</Button>
				)}
			</CardHeader>

			<CardContent className="space-y-4">
				{summaryQuery.data && hasReviews && (
					<ReviewSummaryView summary={summaryQuery.data} />
				)}

				<ReviewListView
					reviews={reviewsPage?.items ?? []}
					currentUserId={user?.id}
					isLoading={reviewsQuery.isLoading}
					isError={reviewsQuery.isError}
					emptyDescription={emptyDescription}
					onWriteFirst={canWrite ? () => setDialog({ kind: 'create' }) : undefined}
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
			</CardContent>

			{dialog && (dialog.kind === 'create' || dialog.kind === 'edit') && (
				<ReviewFormDialog
					open
					editingReview={dialog.kind === 'edit' ? dialog.review : null}
					isSubmitting={createMutation.isPending || updateMutation.isPending}
					onOpenChange={(open) => {
						if (!open) setDialog(null);
					}}
					onSubmitValues={async (values) => {
						try {
							if (dialog.kind === 'edit') {
								await updateMutation.mutateAsync({
									reviewId: dialog.review.id,
									request: {
										rating: values.rating,
										comment: values.comment.trim() || null,
									},
								});
							} else {
								await createMutation.mutateAsync({
									rating: values.rating,
									comment: values.comment.trim() || null,
								});
							}
							setDialog(null);
						} catch (error) {
							notify.error(error);
						}
					}}
				/>
			)}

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
		</Card>
	);
}
