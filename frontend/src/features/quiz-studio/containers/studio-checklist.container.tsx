import { Settings, Sparkles } from '@/shared/icons';
import { localize } from '@/lib/language';
import { useWatch, type UseFormReturn } from 'react-hook-form';
import type { PublishValidationError } from '@/shared/api/api-error';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover';
import { QUIZ_STUDIO_MESSAGES } from '../configurations/messages.const';
import type { QuizStudioFormValues } from '../configurations/quiz-studio.schema';
import { type ServerPublishCheck, usePublishChecklist } from '../hooks/use-publish-checklist';
import { PublishChecklistView } from '../views/publish-checklist.view';

interface Props {
	onSettings: () => void;
	onGenerate: () => void;
	generateDisabled: boolean;
	blocked: boolean;
	form: UseFormReturn<QuizStudioFormValues>;
	serverCheck: ServerPublishCheck | undefined;
	suppressErrors?: boolean;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onSelect: (error: PublishValidationError) => void;
}

export function StudioChecklistContainer({
	onSettings,
	onGenerate,
	generateDisabled,
	form,
	serverCheck,
	blocked,
	suppressErrors = false,
	open,
	onOpenChange,
	onSelect,
}: Props) {
	const questions = useWatch({ control: form.control, name: 'questions' });
	const primaryTopic = useWatch({ control: form.control, name: 'primaryTopicId' });
	const missingTopics = primaryTopic ? 0 : (questions?.filter((question) => !question.topicId).length ?? 0);
	const checklist = usePublishChecklist(form, serverCheck, !suppressErrors);
	const count = suppressErrors ? 0 : checklist.length;
	const label = count
		? QUIZ_STUDIO_MESSAGES.issues(count)
		: QUIZ_STUDIO_MESSAGES.checkBeforePublish;
	return (
		<Popover open={open} onOpenChange={onOpenChange}>
			<PopoverTrigger>
				<button
					type="button"
					disabled={blocked && !count}
					aria-label={label}
					title={label}
					className="studio-btn relative size-11 md:size-11 lg:pointer-fine:size-9"
				>
					<Settings aria-hidden="true" />
					{count > 0 && (
						<span
							aria-hidden="true"
							className="absolute top-0 right-0 min-w-4 rounded-full border border-[var(--studio-error-border)] bg-[var(--studio-error-soft)] px-1 font-mono text-[11px] font-semibold tabular-nums text-[var(--studio-error)]"
						>
							{count}
						</span>
					)}
				</button>
			</PopoverTrigger>
			<PopoverContent className="studio-workbench-overlay w-[380px] max-w-[90vw] max-h-[min(65dvh,var(--available-height))] overscroll-contain border border-[var(--studio-border-strong)] bg-[var(--studio-overlay)] shadow-[var(--studio-shadow-popover)]">
				<div className="studio-tool-menu">
					<button
						type="button"
						onClick={() => {
							onOpenChange(false);
							onSettings();
						}}
					>
						<Settings />
						{QUIZ_STUDIO_MESSAGES.settings}
					</button>
					<button
						type="button"
						disabled={generateDisabled}
						onClick={() => {
							onOpenChange(false);
							onGenerate();
						}}
					>
						<Sparkles />
						{QUIZ_STUDIO_MESSAGES.aiGenerateButton}
					</button>
				</div>
				<details className="my-3 text-sm text-text-secondary">
					<summary className="cursor-pointer py-2 font-medium">
						{localize('Saving and publishing', 'Lưu nháp và xuất bản')}
					</summary>
					<p>{localize(
						'Enter a title and select a subject to save. A draft keeps your edits. Publish to let learners use the new version.',
						'Nhập tiêu đề và chọn môn để lưu nháp. Bản nháp giữ các chỉnh sửa của bạn. Xuất bản để học sinh làm phiên bản mới.',
					)}</p>
					<p className="mt-2">{localize(
						'Before publishing, complete each question and its answer key. Existing assignments keep their original version.',
						'Trước khi xuất bản, hoàn thành nội dung và đáp án từng câu. Bài đã giao vẫn dùng phiên bản cũ.',
					)}</p>
				</details>
				{missingTopics > 0 && (
					<p className="my-3 text-sm text-text-secondary">
						{localize('Questions without a topic', 'Số câu chưa gắn chủ đề')} · {missingTopics}.{' '}
						{localize(
							'These questions still count toward scores but do not appear on skill maps or class heatmaps. Choose a topic in question options or publish as is.',
							'Các câu này vẫn tính điểm nhưng không hiện trên bản đồ kỹ năng và bản đồ nhiệt của lớp. Bạn có thể chọn chủ đề trong tùy chọn câu hỏi hoặc xuất bản ngay.',
						)}
					</p>
				)}
				{suppressErrors ? (
					<p>{QUIZ_STUDIO_MESSAGES.checklistHint}</p>
				) : checklist.length ? (
					<PublishChecklistView
						errors={checklist}
						onSelect={(error) => {
							onOpenChange(false);
							onSelect(error);
						}}
					/>
				) : (
					<p>{QUIZ_STUDIO_MESSAGES.ready}</p>
				)}
			</PopoverContent>
		</Popover>
	);
}
