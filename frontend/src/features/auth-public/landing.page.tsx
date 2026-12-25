import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, BookOpen, GraduationCap, HeartHandshake, Radio, Users } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { formatJoinCode } from '@/shared/lib/format';
import { BrandLogo, Button, Card, Input } from '@/shared/ui';
import { fetchFeaturedSubjects } from './auth.api';

const ROLE_CARDS = [
	{
		title: 'Học sinh',
		description: 'Luyện đề theo chủ đề, ôn lại câu sai, trò chuyện cùng Gia sư AI và khám phá Arcade.',
		icon: GraduationCap,
		to: APP_ROUTES.register,
	},
	{
		title: 'Giáo viên',
		description: 'Quản lý lớp học, giao bài, chấm nhận xét, mở phòng thi Live và soạn đề với Trợ lý AI.',
		icon: Users,
		to: APP_ROUTES.register,
	},
	{
		title: 'Phụ huynh',
		description: 'Liên kết tài khoản con, theo dõi tiến độ học tập và nhận báo cáo tuần sáng Thứ 2.',
		icon: HeartHandshake,
		to: APP_ROUTES.register,
	},
];

export default function LandingPage() {
	const [joinCode, setJoinCode] = React.useState('');
	const [codeError, setCodeError] = React.useState<string | null>(null);
	const navigate = useNavigate();

	const { data: subjects = [] } = useQuery({
		queryKey: ['public-subjects-preview'],
		queryFn: fetchFeaturedSubjects,
		staleTime: 60_000,
	});

	const handleJoin = (event: React.FormEvent) => {
		event.preventDefault();
		const normalized = formatJoinCode(joinCode);
		if (normalized.length < 4) {
			setCodeError('Vui lòng nhập Mã tham gia hợp lệ');
			return;
		}
		setCodeError(null);
		navigate(APP_ROUTES.joinSession(normalized));
	};

	return (
		<div className="flex min-h-dvh flex-col">
			{/* Top Navigation */}
			<header className="sticky top-0 z-30 border-b border-border-subtle bg-surface-default/95 backdrop-blur">
				<div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-3 px-4 md:px-6">
					<Link to={APP_ROUTES.landing}>
						<BrandLogo />
					</Link>
					<nav className="flex items-center gap-2 sm:gap-3">
						<Link
							to={APP_ROUTES.quizzesAll}
							className="hidden text-sm font-medium text-text-subtle hover:text-brand-strong sm:inline-block"
						>
							Khám phá bộ đề
						</Link>
						<Button asChild variant="ghost">
							<Link to={APP_ROUTES.login}>Đăng nhập</Link>
						</Button>
						<Button asChild variant="primary">
							<Link to={APP_ROUTES.register}>Đăng ký</Link>
						</Button>
					</nav>
				</div>
			</header>

			<main className="mx-auto w-full max-w-[1200px] flex-1 space-y-14 px-4 py-10 md:px-6 md:py-16">
				{/* Hero + Join Ticket */}
				<section className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
					<div className="space-y-5 lg:col-span-7">
						<span className="inline-flex items-center gap-2 rounded-full border border-brand-default/25 bg-brand-subtle px-3 py-1 text-xs font-semibold text-on-brand-subtle">
							Nền tảng học tập tương tác dành cho Việt Nam
						</span>
						<h1 className="type-display text-text-default">
							Học chủ động, luyện đề thông minh và kết nối lớp học trong một không gian
						</h1>
						<p className="type-body max-w-xl text-text-subtle">
							QuizMate đồng hành cùng học sinh, giáo viên và phụ huynh từ tự luyện hàng ngày,
							phòng thi Live theo thời gian thực cho đến Studio soạn đề có Trợ lý AI.
						</p>
						<div className="flex flex-wrap items-center gap-3 pt-1">
							<Button asChild variant="primary" size="lg">
								<Link to={APP_ROUTES.register}>
									Bắt đầu miễn phí
									<ArrowRight className="size-4" aria-hidden="true" />
								</Link>
							</Button>
							<Button asChild variant="secondary" size="lg">
								<Link to={APP_ROUTES.quizzesAll}>Khám phá bộ đề</Link>
							</Button>
						</div>
					</div>

					<Card className="bg-notebook-grid border-brand-default/30 p-6 lg:col-span-5">
						<div className="flex items-center gap-2.5 text-brand-strong">
							<Radio className="size-5" aria-hidden="true" />
							<h2 className="type-h3 text-text-default">Vào phòng thi Live</h2>
						</div>
						<p className="mt-1.5 text-sm text-text-subtle">
							Nhập Mã tham gia do giáo viên cung cấp để tham gia ngay.
						</p>
						<form onSubmit={handleJoin} className="mt-4 space-y-3" noValidate>
							<div>
								<label htmlFor="landing-join-code" className="sr-only">
									Mã tham gia
								</label>
								<Input
									id="landing-join-code"
									value={joinCode}
									onChange={(e) => {
										setJoinCode(e.target.value);
										if (codeError) setCodeError(null);
									}}
									placeholder="Ví dụ: QM82KA"
									error={Boolean(codeError)}
									aria-describedby={codeError ? 'landing-join-error' : undefined}
									className="join-code-display text-center text-lg font-bold"
								/>
								{codeError && (
									<p id="landing-join-error" role="alert" className="mt-1.5 text-xs font-medium text-danger-foreground">
										{codeError}
									</p>
								)}
							</div>
							<Button type="submit" variant="primary" size="lg" className="w-full">
								Tham gia ngay
							</Button>
						</form>
					</Card>
				</section>

				{/* 3 Roles */}
				<section className="space-y-5">
					<div className="space-y-1">
						<h2 className="type-h2 text-text-default">Thiết kế cho từng vai trò</h2>
						<p className="text-sm text-text-subtle">
							Một tài khoản có thể sử dụng linh hoạt nhiều vai trò và chuyển đổi nhanh bất cứ lúc nào.
						</p>
					</div>
					<div className="grid grid-cols-1 gap-4 md:grid-cols-3">
						{ROLE_CARDS.map((card) => {
							const Icon = card.icon;
							return (
								<Card key={card.title} className="flex flex-col gap-3 p-5">
									<div className="flex size-11 items-center justify-center rounded-control bg-brand-subtle text-brand-strong">
										<Icon className="size-5" aria-hidden="true" />
									</div>
									<h3 className="type-h3 text-text-default">{card.title}</h3>
									<p className="flex-1 text-sm text-text-subtle">{card.description}</p>
									<Link
										to={card.to}
										className="inline-flex min-h-[44px] items-center gap-1 text-sm font-semibold text-brand-strong hover:underline md:min-h-0"
									>
										<span>Bắt đầu với vai trò {card.title.toLowerCase()}</span>
										<ArrowRight className="size-4" aria-hidden="true" />
									</Link>
								</Card>
							);
						})}
					</div>
				</section>

				{/* Featured Subjects */}
				{subjects.length > 0 && (
					<section className="space-y-5">
						<div className="flex items-center justify-between gap-3">
							<h2 className="type-h2 text-text-default">Môn học nổi bật</h2>
							<Link
								to={APP_ROUTES.subjects}
								className="text-sm font-semibold text-brand-strong hover:underline"
							>
								Xem tất cả
							</Link>
						</div>
						<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
							{subjects.map((subject) => (
								<Link key={subject.id} to={APP_ROUTES.subjectDetail(subject.slug)}>
									<Card variant="interactive" className="flex items-start gap-3 p-4">
										<div className="flex size-10 shrink-0 items-center justify-center rounded-control bg-brand-subtle text-brand-strong">
											<BookOpen className="size-5" aria-hidden="true" />
										</div>
										<div className="min-w-0">
											<p className="font-semibold text-text-default truncate">{subject.name}</p>
											{subject.description && (
												<p className="mt-0.5 line-clamp-2 text-xs text-text-subtle clamp-vi">
													{subject.description}
												</p>
											)}
										</div>
									</Card>
								</Link>
							))}
						</div>
					</section>
				)}
			</main>

			<footer className="border-t border-border-subtle bg-surface-default">
				<div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3 px-4 py-6 text-xs text-text-muted md:px-6">
					<span>© {new Date().getFullYear()} QuizMate</span>
					<div className="flex items-center gap-4">
						<Link to={APP_ROUTES.subjects} className="inline-flex min-h-[44px] items-center hover:text-brand-strong md:min-h-0">
							Môn học
						</Link>
						<Link to={APP_ROUTES.quizzesAll} className="inline-flex min-h-[44px] items-center hover:text-brand-strong md:min-h-0">
							Tất cả bộ đề
						</Link>
						<Link to={APP_ROUTES.login} className="inline-flex min-h-[44px] items-center hover:text-brand-strong md:min-h-0">
							Đăng nhập
						</Link>
					</div>
				</div>
			</footer>
		</div>
	);
}
