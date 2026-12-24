import { Link } from 'react-router-dom';
import { APP_ROUTES as R } from '@/config/app-routes';
import { Brand } from '@/shared/ui/brand';
import { Input } from '@/shared/ui/input';
import { SelectField, SelectOption } from '@/shared/ui/select-field';
import { BookOpen, School, Landmark, BriefcaseBusiness } from 'lucide-react';
import { useState } from 'react';
import { gradeLabel, useCurriculumOptions } from '@/features/curriculum';
import { localize } from '@/lib/language';
import type { SessionUser } from '@/shared/auth/session.queries';
import { EDUCATION_STAGE_VALUES, type EducationStage } from '@/shared/types/enums';
import { Button } from '@/shared/ui/button';
import { LoadError } from '@/shared/ui/load-error';
import { Skeleton } from '@/shared/ui/skeleton';
import { FavoriteSubjectsContainer } from './favorite-subjects.container';
import { useStudentProfileMutation } from '../hooks/account.queries';

const stages = [
	['Primary', localize('Primary', 'Tiểu học'), BookOpen],
	['LowerSecondary', localize('Lower secondary', 'THCS'), School],
	['UpperSecondary', localize('Upper secondary', 'THPT'), BookOpen],
	['HigherEd', localize('Higher education', 'Đại học'), Landmark],
	['Professional', localize('Professional', 'Chuyên nghiệp'), BriefcaseBusiness],
] as const;
export function LearningSetupContainer({
	user,
	standalone = false,
}: {
	user: SessionUser;
	standalone?: boolean;
}) {
	const profile = user.studentProfile;
	const [goal, setGoal] = useState(profile?.learningGoal ?? '');
	const [curriculum, setCurriculum] = useState(profile?.curriculumId ?? undefined);
	const [filter, setFilter] = useState<string>();
	const [gradeId, setGradeId] = useState<number>();
	const [favorites, setFavorites] = useState<number[]>([]);
	const save = useStudentProfileMutation();
	const { options, curriculumId, grades, curriculums } = useCurriculumOptions(curriculum);
	const grade = options.find((g) => g.id === gradeId);
	const failure = [grades, curriculums].find((q) => q.isError);
	const stage =
		grade && Object.prototype.hasOwnProperty.call(EDUCATION_STAGE_VALUES, grade.educationStage)
			? (grade.educationStage as EducationStage)
			: undefined;
	function submit(skip: boolean) {
		if (save.isPending) return;
		const selectedStage = skip ? profile?.educationStage : stage;
		save.mutate({
			educationStage: selectedStage ? EDUCATION_STAGE_VALUES[selectedStage] : null,
			curriculumId: skip
				? (profile?.curriculumId ??
					curriculums.data?.find((c) => c.code === 'VN-MOET' && c.isActive)?.id ??
					null)
				: curriculumId,
			gradeId: skip ? null : (grade?.id ?? null),
			learningGoal: skip ? (profile?.learningGoal ?? null) : goal.trim() || null,
			favoriteSubjectIds: skip ? undefined : favorites,
			onboardingDismissed: skip,
		});
	}
	function resetGrade() {
		setGradeId(undefined);
		setFavorites([]);
	}
	const skip = (
		<Button variant="outline" disabled={save.isPending} onClick={() => submit(true)}>
			{localize('Skip', 'Để sau')}
		</Button>
	);
	const Heading = standalone ? 'h1' : 'h2';
	const card = (
		<section
			id="setup-form"
			className="mx-auto w-full max-w-xl space-y-5 rounded-(--radius-hero) border border-border-subtle bg-surface-default p-5 shadow-overlay md:p-7 lg:max-w-3xl lg:p-8"
		>
			<p className="sm:hidden flex flex-wrap items-center gap-2 type-caption text-text-subtle">
				<strong className="inline-flex items-center rounded-full bg-brand-subtle px-2.5 py-0.5 text-brand-strong">
					{localize('Step 1/2', 'Bước 1/2')}
				</strong>
				<span>
					{localize('Learning preferences (optional)', 'Sở thích học tập (tùy chọn)')}
				</span>
			</p>
			<ol className="hidden sm:flex items-center gap-1 type-caption md:gap-2">
				{[
					localize('Grade', 'Cấp học & Khối'),
					localize('Subjects', 'Môn yêu thích'),
					localize('Goal', 'Mục tiêu'),
				].map((label, i) => {
					const active = i === 0 || (grade && (i === 1 || goal.trim()));
					return (
						<li
							key={label}
							className={
								'flex items-center gap-2 whitespace-nowrap max-[370px]:whitespace-normal not-last:flex-1 not-last:after:h-px not-last:after:flex-1 not-last:after:bg-border-control ' +
								(active ? 'text-brand-default' : 'text-text-subtle')
							}
						>
							<span
								className={
									'grid size-5 shrink-0 place-items-center rounded-full font-mono text-xs font-semibold tabular-nums ' +
									(active
										? 'bg-brand-default text-white'
										: 'bg-brand-subtle text-brand-strong')
								}
							>
								{i + 1}
							</span>
							{label}
						</li>
					);
				})}
			</ol>
			<div>
				<Heading className="type-h2 lg:type-h1">
					<span className="hidden sm:max-lg:inline">
						{localize('Personalize your homepage', 'Cá nhân hóa trang chủ')}
					</span>
					<span className="sm:hidden">
						{localize('Personalize learning', 'Cá nhân hóa học tập')}
					</span>
					<span className="hidden lg:inline">
						{localize(
							'Personalize your learning',
							'Cá nhân hóa trải nghiệm học của bạn',
						)}
					</span>
				</Heading>
				<p className="mt-1 type-small text-text-subtle">
					{localize(
						'Choose a grade for practice suggestions. Change it later in Settings.',
						'Thông tin này giúp QuizMate gợi ý đúng bộ đề VN-MOET trên trang chủ. Bạn có thể bỏ qua bất cứ lúc nào.',
					)}
				</p>
			</div>
			<fieldset disabled={save.isPending} className="min-w-0 space-y-4">
				{failure ? (
					<LoadError mode="inline" onRetry={() => void failure.refetch()} />
				) : curriculums.isLoading ? (
					<Skeleton className="h-16" />
				) : (
					<>
						<div className="hidden grid-cols-5 gap-3 lg:grid">
							{stages.map(([key, label, Icon]) => (
								<Button
									key={key}
									disabled={!options.some((g) => g.educationStage === key)}
									className="flex-col px-1 py-3"
									variant={(filter ?? stage) === key ? 'selected' : 'outline'}
									aria-pressed={(filter ?? stage) === key}
									onClick={() => {
										if (stage === key) {
											setFilter(undefined);
											return;
										}
										setFilter(filter === key ? undefined : key);
										resetGrade();
									}}
								>
									<Icon />
									{label}
								</Button>
							))}
						</div>
						<div className="flex flex-col gap-2.5 sm:grid sm:grid-cols-2 sm:gap-3">
							<div className="grid min-w-0 gap-1">
								<span className="type-caption max-lg:sr-only">
									{localize('Curriculum', 'Chương trình học')}
								</span>
								<SelectField
									aria-label={localize('Curriculum', 'Chương trình học')}
									value={curriculumId?.toString() ?? ''}
									onChange={(value) => {
										setCurriculum(Number(value));
										setFilter(undefined);
										resetGrade();
									}}
								>
									{curriculums.data
										?.filter((c) => c.isActive)
										.map((c) => (
											<SelectOption key={c.id} value={String(c.id)}>
												{c.code}
											</SelectOption>
										))}
								</SelectField>
							</div>
							<div className="grid min-w-0 gap-1">
								<span className="type-caption max-lg:sr-only">
									{localize('Grade', 'Khối lớp')}
								</span>
								{grades.isLoading ? (
									<Skeleton className="h-10" />
								) : options.length ? (
									<SelectField
										aria-label={localize('Grade', 'Khối lớp')}
										placeholder={localize('Choose grade', 'Chọn lớp')}
										value={gradeId?.toString() ?? ''}
										onChange={(value) => {
											if (Number(value) !== gradeId) {
												setGradeId(Number(value));
												setFavorites([]);
											}
										}}
									>
										<SelectOption disabled value="">
											{localize('Choose grade', 'Chọn lớp')}
										</SelectOption>
										{options
											.filter((g) => !filter || g.educationStage === filter)
											.map((g) => (
												<SelectOption key={g.id} value={String(g.id)}>
													{gradeLabel(g.name)}
												</SelectOption>
											))}
									</SelectField>
								) : (
									<p>
										{localize(
											'No grades available yet.',
											'Chưa có lớp khả dụng.',
										)}
									</p>
								)}
							</div>
						</div>
					</>
				)}
				{grade && (
					<FavoriteSubjectsContainer
						setup
						gradeId={grade.id}
						selected={favorites}
						onChange={setFavorites}
					/>
				)}
				<label className="grid gap-2 type-caption">
					{localize('Learning goal (optional)', 'Mục tiêu học tập (tùy chọn)')}
					<Input
						value={goal}
						maxLength={250}
						onChange={(e) => setGoal(e.target.value)}
						placeholder={localize('Enter your goal…', 'Nhập mục tiêu học tập của bạn…')}
					/>
				</label>
				{save.isError && (
					<p role="alert" className="text-danger">
						{localize(
							'Could not save. Please try again.',
							'Chưa lưu được. Vui lòng thử lại.',
						)}
					</p>
				)}
				<div className="flex flex-col-reverse justify-end gap-2 md:flex-row">
					{skip}
					<Button
						disabled={!grade || !!failure || save.isPending}
						loading={save.isPending}
						onClick={() => submit(false)}
					>
						{localize('Save and start', 'Lưu & bắt đầu')}
					</Button>
				</div>
			</fieldset>
		</section>
	);
	if (!standalone) return card;
	return (
		<div className="flex min-h-dvh flex-col">
			<header className="flex h-14 items-center justify-between border-b bg-surface-default px-4 md:h-16 md:px-8">
				<Link to={R.home}>
					<Brand lightCyan />
				</Link>
				{skip}
			</header>
			<main
				id="setup"
				tabIndex={-1}
				className="oli-airy grid flex-1 place-items-center p-4 outline-none!"
			>
				{card}
			</main>
		</div>
	);
}
