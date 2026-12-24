import { localize } from '@/lib/language';
import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BookOpen, MoveRight, ShieldCheck } from '@/shared/icons';
import { Button } from '@/shared/ui/button';
import { JoinCodeForm } from '@/shared/ui/join-code-form';
import { APP_ROUTES as R } from '@/config/app-routes';
import { LiveSessionPreview } from './live-session-preview.view';
import { LANDING_MESSAGES as M } from '../configurations/messages.const';
import { NavbarSectionView } from './navbar-section.view';

type HeroSectionProps = {
	startUrl: string;
	isAuthenticated: boolean;
	onJoin: (code: string) => void;
};

export function LiveJoinSection({ startUrl, onJoin }: Omit<HeroSectionProps, 'isAuthenticated'>) {
	const { hash } = useLocation();
	const join = useRef<HTMLElement>(null);
	useEffect(() => {
		if (hash !== '#join') return;
		const frame = requestAnimationFrame(() => join.current?.querySelector('input')?.focus());
		return () => cancelAnimationFrame(frame);
	}, [hash]);
	return (
		<section
			ref={join}
			id="join"
			className="mx-auto flex max-w-[76.5rem] flex-wrap justify-between gap-2 px-4 pt-3 md:px-6"
		>
			<details open={hash === '#join'}>
				<summary className="cursor-pointer type-small font-semibold text-brand-strong">
					{M.joinTitle}
				</summary>
				<div className="mt-3 max-w-md">
					<JoinCodeForm ticket onJoin={onJoin} />
					<Link
						className="mt-3 inline-block font-semibold text-brand-default"
						to={startUrl}
					>
						{M.createQuiz}
					</Link>
				</div>
			</details>
		</section>
	);
}
export function HeroSectionView({ isAuthenticated }: Pick<HeroSectionProps, 'isAuthenticated'>) {
	const photo = (
		<img className="h-36 w-full object-cover md:h-48" src="/light-cyan/group.png" alt="" />
	);
	const badge = (
		<span className="inline-flex items-center gap-2 self-start rounded-full border border-brand-default bg-surface-default px-3 py-1 type-caption text-brand-strong">
			<ShieldCheck size={14} />
			<span className="md:hidden">{localize('VN-MOET', 'Chuẩn VN-MOET')}</span>
			<span className="hidden md:max-lg:inline">
				{localize('VN-MOET curriculum', 'Chuẩn chương trình VN-MOET')}
			</span>
			<span className="hidden lg:inline">
				{localize('Vietnamese curriculum', 'Chuẩn chương trình giáo dục VN-MOET')}
			</span>
		</span>
	);
	return (
		<>
			<header className="sticky top-0 z-30 border-b bg-surface-default/95 backdrop-blur">
				<NavbarSectionView isAuthenticated={isAuthenticated} />
			</header>
			<section className="border-b bg-surface-default bg-linear-to-br from-brand-subtle via-surface-default to-background-default px-4 py-4 md:px-6 md:py-7 lg:py-14">
				<div className="mx-auto grid max-w-[73.5rem] items-center gap-6 max-lg:overflow-hidden max-lg:rounded-(--radius-hero) max-lg:border max-lg:bg-surface-default lg:grid-cols-2 lg:gap-12">
					<div className="relative lg:hidden">
						{photo}
						<div
							aria-hidden="true"
							className="pointer-events-none absolute inset-0 bg-linear-to-b from-brand-on-subtle/75 to-transparent"
						/>
						<div className="absolute inset-x-4 top-4 flex">{badge}</div>
					</div>
					<div className="flex min-w-0 flex-col gap-4 max-lg:px-4 max-lg:pb-5 md:gap-5 md:max-lg:px-7">
						<div className="hidden lg:block">{badge}</div>
						<h1 className="type-h1 text-balance lg:type-display">
							<span className="md:hidden">
								{localize('Learn actively,', 'Học chủ động,')}
							</span>
							<span className="hidden md:inline">
								{localize('Learn every day,', 'Học chủ động mỗi ngày,')}
							</span>{' '}
							<span className="text-brand-default">
								{localize('close gaps', 'lấp đúng lỗ hổng')}
							</span>{' '}
							{localize('in your knowledge', 'kiến thức')}
						</h1>
						<p className="max-w-xl text-text-subtle lg:text-lg">
							<span className="md:hidden">
								{localize(
									'Six auto-graded question types, live sessions, classes and an AI tutor for each attempt.',
									'6 dạng câu tự chấm, phòng thi Live, lớp học và Gia sư AI bám sát bài làm.',
								)}
							</span>
							<span className="hidden md:max-lg:inline">
								{localize(
									'Six auto-graded question types, live sessions, class management and an AI tutor for students, teachers and parents.',
									'6 dạng câu hỏi tự chấm, phòng thi Live thời gian thực, quản lý lớp học và Gia sư AI đồng hành cùng học sinh, giáo viên, phụ huynh.',
								)}
							</span>
							<span className="hidden lg:inline">
								{localize(
									'Practise with six auto-graded question types, live sessions, classes, assignments and an AI tutor that follows each attempt.',
									'Nền tảng ôn tập toàn diện với 6 dạng câu hỏi tự chấm, phòng thi Live thời gian thực, quản lý lớp học — bài tập và Gia sư AI bám sát từng bài làm.',
								)}
							</span>
						</p>
						<div className="flex flex-col gap-3 sm:flex-row">
							<Button asChild className="min-h-11">
								<Link to={isAuthenticated ? R.home : R.register}>
									{isAuthenticated ? (
										M.home
									) : (
										<>
											<span className="md:hidden">
												{localize('Start free', 'Bắt đầu miễn phí')}
											</span>
											<span className="hidden md:max-lg:inline">
												{localize('Create an account', 'Tạo tài khoản')}
											</span>
											<span className="hidden lg:inline">
												{localize(
													'Create a free account',
													'Tạo tài khoản miễn phí',
												)}
											</span>
										</>
									)}
									<MoveRight />
								</Link>
							</Button>
							<Button asChild variant="outline" className="min-h-11">
								<Link to={R.quizzes}>
									<BookOpen />
									{localize('Explore quizzes', 'Khám phá bộ đề')}
								</Link>
							</Button>
						</div>
						<div className="hidden grid-cols-3 gap-3 border-t pt-4 md:grid">
							{[
								['6', localize('Auto-graded formats', 'Dạng câu tự chấm')],
								['4', localize('Flexible roles', 'Vai trò linh hoạt')],
								['Live', localize('Live PIN', 'Mã PIN trực tiếp')],
							].map(([value, label]) => (
								<div key={value}>
									<strong className="type-h3 font-mono tabular-nums text-brand-strong">
										{value}
									</strong>
									<p className="type-small text-text-subtle">{label}</p>
								</div>
							))}
						</div>
					</div>
					<div className="hidden overflow-hidden rounded-(--radius-hero) border bg-surface-default shadow-overlay lg:block">
						<div className="relative">
							{photo}
							<div className="absolute inset-x-0 bottom-0 flex items-center gap-3 bg-linear-to-t from-text-default/85 to-transparent px-5 pt-10 pb-4 text-text-on-brand">
								<span className="type-small">
									{localize('Math · Grade 8', 'Toán học · Lớp 8')}
								</span>
								<span className="rounded-full bg-brand-strong px-3 py-1 type-caption">
									{M.tryQuestion}
								</span>
							</div>
						</div>
						<div className="p-6">
							<LiveSessionPreview />
						</div>
					</div>
				</div>
			</section>
		</>
	);
}
