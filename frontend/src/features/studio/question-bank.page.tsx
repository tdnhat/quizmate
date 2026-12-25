import * as React from 'react';
import { CheckSquare, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { APP_ROUTES } from '@/config/routes';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { COGNITIVE_LEVEL_LABELS, QUESTION_TYPE_LABELS, getEnumLabel } from '@/shared/constants/enums';
import { cn } from '@/shared/lib/cn';
import { formatPercent } from '@/shared/lib/format';
import { Button, Card, EmptyState, ListToolbar, PageHeader, Skeleton, StatusBadge } from '@/shared/ui';
import { useImportFromBankMutation, useQuestionBankQuery } from './studio.api';

/** 08.07–08.09 & 08.13–08.18: Question Bank with usage stats, bulk select & custom topic labels. */
export default function QuestionBankPage() {
	const navigate = useNavigate();
	const [searchParams] = useSearchParams();
	const targetQuizId = searchParams.get('quizId');

	const [scope, setScope] = React.useState<'All' | 'Mine' | 'Public'>('All');
	const [search, setSearch] = React.useState('');
	const [selectedIds, setSelectedIds] = React.useState<number[]>([]);

	const { data, isLoading } = useQuestionBankQuery(scope, search);
	const importMutation = useImportFromBankMutation();

	const toggleSelect = (id: number) => {
		setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
	};

	const handleBulkInsert = () => {
		if (!targetQuizId || selectedIds.length === 0) return;
		importMutation.mutate(
			{ quizId: Number(targetQuizId), questionBankItemIds: selectedIds },
			{
				onError: () => toast.error('Chưa chèn được câu hỏi. Hãy mở lại bản nháp và thử lại.'),
				onSuccess: () => {
					toast.success(`Đã chèn ${selectedIds.length} câu hỏi vào bộ đề`);
					setSelectedIds([]);
					navigate(APP_ROUTES.quizEdit(targetQuizId));
				},
			},
		);
	};

	return (
		<div className="space-y-5">
			<PageHeader
				title="Ngân hàng câu hỏi"
				description="Tra cứu, xem tỉ lệ đúng và chọn hàng loạt câu hỏi để chèn vào bộ đề"
				actions={
					targetQuizId && selectedIds.length > 0 ? (
						<Button variant="primary" onClick={handleBulkInsert} isLoading={importMutation.isPending}>
							<CheckSquare className="size-4" aria-hidden="true" />
							<span>Chèn ({selectedIds.length})</span>
						</Button>
					) : (
						<Button variant="primary" onClick={() => navigate(targetQuizId ? APP_ROUTES.quizEdit(targetQuizId) : APP_ROUTES.studio)}>
							<Plus className="size-4" aria-hidden="true" />
							<span>{targetQuizId ? 'Về bản nháp' : 'Mở Studio để soạn câu'}</span>
						</Button>
					)
				}
			/>

			<div className="flex flex-wrap items-center justify-between gap-3">
				<div className="flex gap-2">
					{(
						[
							{ key: 'All', label: 'Tất cả' },
							{ key: 'Mine', label: 'Của tôi' },
							{ key: 'Public', label: 'Công khai' },
						] as Array<{ key: 'All' | 'Mine' | 'Public'; label: string }>
					).map((tab) => (
						<button
							key={tab.key}
							type="button"
							onClick={() => setScope(tab.key)}
							className={cn(
								'min-h-[38px] rounded-full border px-4 text-sm font-medium cursor-pointer',
								scope === tab.key
									? 'border-brand-default bg-brand-subtle text-on-brand-subtle font-semibold'
									: 'border-border-control bg-surface-default text-text-subtle hover:bg-surface-subtle',
							)}
						>
							{tab.label}
						</button>
					))}
				</div>
				<ListToolbar
					search={search}
					onSearchChange={setSearch}
					searchPlaceholder="Tìm nội dung câu hỏi..."
					className="flex-1 max-w-sm"
				/>
			</div>

			{isLoading ? (
				<div className="space-y-3">
					<Skeleton className="h-24 w-full" />
					<Skeleton className="h-24 w-full" />
					<Skeleton className="h-24 w-full" />
				</div>
			) : data && data.items.length > 0 ? (
				<div className="space-y-3">
					{data.items.map((item) => {
						const selected = selectedIds.includes(item.id);
						return (
							<Card
								key={item.id}
								variant={selected ? 'selected' : 'default'}
								className="flex items-start gap-3 p-4"
							>
								<input
									type="checkbox"
									checked={selected}
									aria-label={`Chọn câu hỏi ${item.id}`}
									onChange={() => toggleSelect(item.id)}
									className="mt-1 size-4.5 accent-brand-default cursor-pointer"
								/>
								<div className="min-w-0 flex-1 space-y-1.5">
									<p className="text-sm font-medium text-text-default">{item.text}</p>
									<div className="flex flex-wrap items-center gap-2 text-xs text-text-muted">
										<StatusBadge label={getEnumLabel(QUESTION_TYPE_LABELS, item.questionType)} tone="neutral" />
										<StatusBadge label={getEnumLabel(COGNITIVE_LEVEL_LABELS, item.cognitiveLevel)} tone="info" />
										{item.topicName && (
											<span>
												{item.topicName}
												{item.isCustomTopic ? ' (Riêng)' : ''}
											</span>
										)}
										{item.usageCount !== undefined && (
											<span className="type-numeric">Đã dùng trong {item.usageCount} đề</span>
										)}
										{item.correctRatePercent !== undefined && item.correctRatePercent !== null && (
											<span className="type-numeric text-brand-strong font-medium">
												Tỉ lệ đúng: {formatPercent(item.correctRatePercent)}
											</span>
										)}
									</div>
								</div>
							</Card>
						);
					})}
				</div>
			) : (
				<EmptyState
					variant={search ? 'no-results' : 'no-data'}
					title="Không tìm thấy câu hỏi phù hợp"
					description="Thử đổi phạm vi lọc hoặc từ khóa tìm kiếm."
				/>
			)}
		</div>
	);
}
