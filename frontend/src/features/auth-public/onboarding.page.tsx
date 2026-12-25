import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { isApiError } from '@/shared/api/api-error';
import { sessionKeys } from '@/shared/auth/session.queries';
import { cn } from '@/shared/lib/cn';
import { Alert, BrandLogo, Button, Card, FieldWrapper, Textarea } from '@/shared/ui';
import { fetchFeaturedSubjects, updateStudentProfileApi } from './auth.api';

const EDUCATION_STAGES = [
	{ value: 'Primary', label: 'Tiểu học' },
	{ value: 'LowerSecondary', label: 'THCS' },
	{ value: 'UpperSecondary', label: 'THPT' },
	{ value: 'HigherEd', label: 'Đại học / Tự học' },
];

export default function OnboardingPage() {
	const [stage, setStage] = React.useState('LowerSecondary');
	const [favoriteSubjectIds, setFavoriteSubjectIds] = React.useState<number[]>([]);
	const [learningGoal, setLearningGoal] = React.useState('');
	const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
	const navigate = useNavigate();
	const cache = useQueryClient();

	const { data: subjects = [] } = useQuery({
		queryKey: ['onboarding-subjects'],
		queryFn: fetchFeaturedSubjects,
	});

	const available = subjects.filter((subject) => subject.educationStage === stage);
	const selectedGrade = available.find((subject) => favoriteSubjectIds.includes(subject.id));
	const mutation = useMutation({
		mutationFn: updateStudentProfileApi,
		onSuccess: async () => {
			await cache.invalidateQueries({ queryKey: sessionKeys.me() });
			navigate(APP_ROUTES.home, { replace: true });
		},
		onError: (err) => {
			setErrorMsg(isApiError(err) ? err.message : 'Không thể lưu thiết lập học tập.');
		},
	});

	const toggleSubject = (id: number) => {
		setFavoriteSubjectIds((prev) =>
			prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
		);
	};

	const handleSave = () => {
		setErrorMsg(null);
		mutation.mutate({
			educationStage: stage,
			gradeId: selectedGrade?.gradeId,
			curriculumId: selectedGrade?.curriculumId,
			favoriteSubjectIds,
			learningGoal: learningGoal.trim() || null,
			onboardingDismissed: true,
		});
	};

	const handleSkip = () => {
		mutation.mutate({ onboardingDismissed: true });
	};

	return (
		<div className="flex min-h-dvh flex-col items-center justify-center px-4 py-10">
			<div className="w-full max-w-3xl space-y-6">
				<div className="flex justify-center">
					<BrandLogo />
				</div>

				<Card className="space-y-6 p-6 sm:p-8">
					<div className="space-y-1 text-left">
						<h1 className="type-h1 text-text-default">Cá nhân hóa trải nghiệm học của bạn</h1>
						<p className="text-sm text-text-subtle">
							Giúp QuizMate gợi ý bộ đề phù hợp hơn với bạn
						</p>
					</div>

					{errorMsg && (
						<Alert tone="danger" title="Chưa lưu được thiết lập">
							{errorMsg}
						</Alert>
					)}

					<fieldset className="space-y-2">
						<legend className="text-sm font-medium text-text-default">Cấp học hiện tại</legend>
						<div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
							{EDUCATION_STAGES.map((item) => (
								<button
									key={item.value}
									type="button"
									onClick={() => {
										if (stage !== item.value) setFavoriteSubjectIds([]);
										setStage(item.value);
									}}
									aria-pressed={stage === item.value}
									className={cn(
										'min-h-16 rounded-control border px-3 text-sm font-medium transition-colors cursor-pointer',
										stage === item.value
											? 'border-brand-default bg-brand-subtle text-on-brand-subtle font-semibold'
											: 'border-border-control bg-surface-default text-text-subtle hover:bg-surface-subtle',
									)}
								>
									{item.label}
								</button>
							))}
						</div>
					</fieldset>

					{available.length > 0 && (
						<fieldset className="space-y-2">
							<legend className="text-sm font-medium text-text-default">Môn học quan tâm (cùng khối lớp)</legend>
							<div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
								{available.map((subject) => {
									const selected = favoriteSubjectIds.includes(subject.id);
									return (
										<button
											key={subject.id}
											type="button"
											disabled={Boolean(selectedGrade && selectedGrade.gradeId !== subject.gradeId)}
											onClick={() => toggleSubject(subject.id)}
											aria-pressed={selected}
											className={cn(
												'min-h-[40px] disabled:opacity-40 rounded-control border px-3 text-sm font-medium transition-colors cursor-pointer',
												selected
													? 'border-brand-default bg-brand-subtle text-on-brand-subtle font-semibold'
													: 'border-border-control bg-surface-default text-text-subtle hover:bg-surface-subtle',
											)}
										>
											{subject.name}
										</button>
									);
								})}
							</div>
						</fieldset>
					)}

					<FieldWrapper
						id="onboarding-goal"
						label="Mục tiêu cá nhân (không bắt buộc)"
						hint="Ví dụ: Hoàn thành 3 bộ đề Toán mỗi tuần"
					>
						<Textarea
							id="onboarding-goal"
							value={learningGoal}
							onChange={(e) => setLearningGoal(e.target.value)}
							placeholder="Chia sẻ mục tiêu học tập của bạn..."
						/>
					</FieldWrapper>

					<div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4">
						<Button variant="ghost" onClick={handleSkip} disabled={mutation.isPending}>
							Bỏ qua bước này
						</Button>
						<Button variant="primary" size="lg" onClick={handleSave} isLoading={mutation.isPending}>
							Hoàn tất và bắt đầu
						</Button>
					</div>
				</Card>
			</div>
		</div>
	);
}
