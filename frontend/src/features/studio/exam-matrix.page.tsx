import * as React from 'react';
import { Sparkles, TriangleAlert } from 'lucide-react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { PageTopbar } from '@/layouts/app-shell';
import { useSubjectsQuery, useSubjectTopicsQuery } from '@/features/discover/discover.api';
import { isApiError } from '@/shared/api/api-error';
import { Button, Card, EmptyState, FieldWrapper, Input, PageHeader, Select } from '@/shared/ui';
import { useGenerateFromMatrixMutation, useMatrixAvailabilityQuery } from './studio.api';

const COGNITIVE_KEYS = [
	{ key: 'Remember', label: 'Nhận biết' },
	{ key: 'Understand', label: 'Thông hiểu' },
	{ key: 'Apply', label: 'Vận dụng' },
	{ key: 'Analyze', label: 'Vận dụng cao' },
];

/** 08.19–08.21: Exam Matrix wired directly to BE P0-2 `POST /api/question-bank/matrix-availability`. */
export default function ExamMatrixPage() {
	const navigate = useNavigate();
	const [title, setTitle] = React.useState('Đề thi tạo từ Ma trận');
	const [subjectId, setSubjectId] = React.useState<number | null>(null);
	const [scope, setScope] = React.useState('All');
	const [requested, setRequested] = React.useState<Record<string, number>>({});

	const { data: subjects } = useSubjectsQuery();
	const { data: topics = [] } = useSubjectTopicsQuery(subjectId ?? undefined);
	const { data: availability } = useMatrixAvailabilityQuery(subjectId, scope);
	const generateMutation = useGenerateFromMatrixMutation();

	const getAvailable = (topicId: number, cognitiveLevel: string): number =>
		availability?.cells.find(
			(cell) => cell.topicId === topicId && cell.cognitiveLevel === cognitiveLevel,
		)?.availableCount ?? 0;

	const rules = Object.entries(requested)
		.map(([k, count]) => {
			const [topicIdStr, cognitiveLevel] = k.split(':');
			return { topicId: Number(topicIdStr), cognitiveLevel: cognitiveLevel ?? 'Remember', count };
		})
		.filter((rule) => rule.count > 0);

	const totalRequested = rules.reduce((sum, r) => sum + r.count, 0);
	const hasShortage = rules.some((r) => r.count > getAvailable(r.topicId, r.cognitiveLevel));

	const handleGenerate = () => {
		if (!subjectId || rules.length === 0) return;
		generateMutation.mutate(
			{ title: title.trim() || 'Đề thi tạo từ Ma trận', subjectId, scope, rules },
			{
				onSuccess: (quizId) => {
					toast.success('Đã tạo bản nháp bộ đề từ Ma trận');
					navigate(APP_ROUTES.quizEdit(quizId));
				},
				onError: (err) => toast.error(isApiError(err) ? err.message : 'Không thể sinh đề từ Ma trận.'),
			},
		);
	};

	return (
		<div className="space-y-6">
			<PageTopbar items={[{ label: 'Studio & Bộ đề', to: APP_ROUTES.studio }, { label: 'Ma trận đề thi' }]} />
			<PageHeader
				title="Ma trận đề thi"
				description="Phân bổ câu hỏi theo từng chủ đề và mức độ nhận thức dựa trên tồn kho Ngân hàng thực tế"
				actions={
					<Button
						variant="primary"
						disabled={!subjectId || totalRequested === 0 || hasShortage}
						isLoading={generateMutation.isPending}
						onClick={handleGenerate}
					>
						<Sparkles className="size-4" aria-hidden="true" />
						<span>Tạo đề ({totalRequested} câu)</span>
					</Button>
				}
			/>

			<Card className="grid grid-cols-1 gap-4 p-5 md:grid-cols-3">
				<FieldWrapper id="matrix-title" label="Tiêu đề đề thi">
					<Input id="matrix-title" value={title} onChange={(e) => setTitle(e.target.value)} />
				</FieldWrapper>
				<FieldWrapper id="matrix-subject" label="Môn học">
					<Select
						id="matrix-subject"
						value={subjectId ? String(subjectId) : ''}
						onChange={(e) => {
							setSubjectId(e.target.value ? Number(e.target.value) : null);
							setRequested({});
						}}
					>
						<option value="">Chọn môn học</option>
						{(subjects?.items ?? []).map((s) => (
							<option key={s.id} value={s.id}>
								{s.name}
							</option>
						))}
					</Select>
				</FieldWrapper>
				<FieldWrapper id="matrix-scope" label="Phạm vi câu hỏi">
					<Select id="matrix-scope" value={scope} onChange={(e) => setScope(e.target.value)}>
						<option value="All">Tất cả (Của tôi + Công khai)</option>
						<option value="Mine">Chỉ câu của tôi</option>
						<option value="Public">Chỉ câu công khai</option>
					</Select>
				</FieldWrapper>
			</Card>

			{!subjectId ? (
				<EmptyState
					variant="no-data"
					title="Chọn môn học để xem ma trận tồn kho"
					description="Hệ thống sẽ tự động tính số câu khả dụng cho từng ô chủ đề × mức độ nhận thức."
				/>
			) : topics.length === 0 ? (
				<EmptyState
					variant="no-data"
					title="Môn học chưa có chủ đề"
					description="Thêm chủ đề hoặc chọn môn học khác để xây dựng ma trận đề."
				/>
			) : (
				<div className="overflow-x-auto rounded-md border border-border-subtle bg-surface-default">
					<table className="w-full min-w-[680px] border-collapse text-left text-sm">
						<thead className="bg-surface-subtle text-xs font-semibold text-text-subtle">
							<tr>
								<th className="border-b border-border-subtle px-4 py-3">Chủ đề</th>
								{COGNITIVE_KEYS.map((col) => (
									<th key={col.key} className="border-b border-border-subtle px-4 py-3 text-center">
										{col.label}
									</th>
								))}
							</tr>
						</thead>
						<tbody className="divide-y divide-border-subtle">
							{topics.map((topic) => (
								<tr key={topic.id}>
									<td className="px-4 py-3 font-medium text-text-default">{topic.name}</td>
									{COGNITIVE_KEYS.map((col) => {
										const key = `${topic.id}:${col.key}`;
										const avail = getAvailable(topic.id, col.key);
										const req = requested[key] ?? 0;
										const short = req > avail;
										return (
											<td key={col.key} className="px-3 py-2.5 text-center align-top">
												<div className="flex flex-col items-center gap-1">
													<Input
														type="number"
														min={0}
														error={short}
														value={req === 0 ? '' : String(req)}
														placeholder="0"
														onChange={(e) => {
															const num = Math.max(0, Number(e.target.value) || 0);
															setRequested((prev) => ({ ...prev, [key]: num }));
														}}
														className="h-9 w-20 text-center type-numeric"
													/>
													<span className="type-numeric text-[11px] text-text-muted">
														Có sẵn: {avail}
													</span>
													{short && (
														<div className="flex flex-col items-center gap-1 text-[11px] text-danger-foreground">
															<span className="inline-flex items-center gap-0.5 font-medium">
																<TriangleAlert className="size-3" /> Thiếu {req - avail} câu
															</span>
															<button
																type="button"
																onClick={() => setRequested((prev) => ({ ...prev, [key]: avail }))}
																className="text-brand-strong underline cursor-pointer"
															>
																Giảm về {avail}
															</button>
														</div>
													)}
												</div>
											</td>
										);
									})}
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}
		</div>
	);
}
