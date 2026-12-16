import { useState } from 'react';
import { GradeNavigationView, useCurriculumOptions } from '@/features/curriculum';
import { localize } from '@/lib/language';
import type { SessionUser } from '@/shared/auth/session.queries';
import { EDUCATION_STAGE_VALUES, type EducationStage } from '@/shared/types/enums';
import { Button } from '@/shared/ui/button';
import { LoadError } from '@/shared/ui/load-error';
import { Skeleton } from '@/shared/ui/skeleton';
import { FavoriteSubjectsContainer } from './favorite-subjects.container';
import { useStudentProfileMutation } from '../hooks/account.queries';

export function LearningSetupContainer({ user }: { user: SessionUser }) {
	const profile = user.studentProfile;
	const [gradeId, setGradeId] = useState<number>();
	const [favorites, setFavorites] = useState<number[]>([]);
	const save = useStudentProfileMutation();
	const { options, curriculumId, grades, curriculums } = useCurriculumOptions(
		profile?.curriculumId ?? undefined,
	);
	const grade = options.find((g) => g.id === gradeId);
	const failure = [grades, curriculums].find((q) => q.isError);
	const stage =
		grade && Object.prototype.hasOwnProperty.call(EDUCATION_STAGE_VALUES, grade.educationStage)
			? (grade.educationStage as EducationStage)
			: undefined;
	function submit(skip: boolean) {
		const selectedStage = skip ? profile?.educationStage : stage;
		save.mutate({
			educationStage: selectedStage ? EDUCATION_STAGE_VALUES[selectedStage] : null,
			curriculumId: profile?.curriculumId ?? curriculumId,
			gradeId: skip ? null : (grade?.id ?? null),
			learningGoal: profile?.learningGoal ?? null,
			favoriteSubjectIds: skip ? undefined : favorites,
			onboardingDismissed: skip,
		});
	}
	return (
		<section className="space-y-4 rounded-2xl border border-brand-border bg-surface-default p-4 sm:p-6">
			<div className="space-y-1">
				<h2 className="type-h2">
					{localize('What grade are you in?', 'Bạn đang học lớp mấy?')}
				</h2>
				<p className="text-text-subtle">
					{localize(
						'Choose a grade for practice suggestions. You can change it in Settings.',
						'Chọn lớp để nhận bài tập phù hợp. Bạn có thể đổi lại trong Cài đặt.',
					)}
				</p>
			</div>
			<fieldset disabled={save.isPending} className="space-y-4">
				{failure ? (
					<LoadError mode="inline" onRetry={() => void failure.refetch()} />
				) : curriculums.isLoading || grades.isLoading ? (
					<Skeleton className="h-16" />
				) : !options.length ? (
					<p>{localize('No grades available yet.', 'Chưa có lớp khả dụng.')}</p>
				) : (
					<GradeNavigationView
						grades={options}
						selected={gradeId}
						allowAll={false}
						onSelect={(id) => {
							if (id !== gradeId) {
								setGradeId(id);
								setFavorites([]);
							}
						}}
					/>
				)}
				{grade && (
					<FavoriteSubjectsContainer
						gradeId={grade.id}
						selected={favorites}
						onChange={setFavorites}
					/>
				)}
				{save.isError && (
					<p role="alert" className="text-danger">
						{localize(
							'Could not save. Please try again.',
							'Chưa lưu được. Vui lòng thử lại.',
						)}
					</p>
				)}
				<div className="flex flex-wrap justify-end gap-2">
					<Button variant="ghost" onClick={() => submit(true)}>
						{localize('Later', 'Để sau')}
					</Button>
					<Button disabled={!grade || save.isPending} onClick={() => submit(false)}>
						{localize('Save and continue', 'Lưu và tiếp tục')}
					</Button>
				</div>
			</fieldset>
		</section>
	);
}
