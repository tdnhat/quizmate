import { GraduationCap, Presentation, UsersRound, Check } from 'lucide-react';
import { localize as t } from '@/lib/language';
import { LANDING_MESSAGES as M } from '../configurations/messages.const';
const groups = [
	[
		t('Practice quizzes', 'Luyện đề theo môn'),
		t('Review wrong answers', 'Ôn lại câu sai'),
		t('Track skills', 'Theo dõi kỹ năng'),
		t('Join live sessions', 'Vào phòng Live'),
	],
	[
		t('Create quizzes', 'Soạn đề trong Studio'),
		t('Assign work', 'Giao bài theo lớp'),
		t('Host live sessions', 'Tổ chức phòng Live'),
		t('Review submissions', 'Xem bài nộp'),
	],
	[
		t('Link accounts', 'Liên kết tài khoản'),
		t('View progress', 'Xem tiến độ học tập'),
		t('Read weekly reports', 'Xem báo cáo tuần'),
		t('Manage child accounts', 'Quản lý tài khoản con'),
	],
];
export function RolesFeaturedSectionView() {
	return (
		<section
			id="roles"
			className="mx-auto max-w-[76.5rem] space-y-4 px-4 py-6 md:px-6 lg:space-y-8 lg:py-12"
		>
			<div className="flex items-end justify-between gap-8 md:max-lg:hidden">
				<div>
					<p className="mb-2 hidden type-caption text-brand-default lg:block">
						{t('LEARNING IN ONE PLACE', 'MỘT NỀN TẢNG · NHIỀU VAI TRÒ')}
					</p>
					<h2 className="type-h3 lg:type-h1">
						<span className="lg:hidden">
							{t('For every role', 'Dành cho mọi vai trò')}
						</span>
						<span className="hidden lg:inline">
							{t(
								'Designed for every learner',
								'Thiết kế chuyên biệt cho từng người dùng',
							)}
						</span>
					</h2>
				</div>
				<p className="hidden max-w-sm text-right type-small text-text-subtle lg:block">
					{M.rolesDescription}
				</p>
			</div>
			<div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
				{M.roles.map((role, index) => {
					const Icon = [GraduationCap, Presentation, UsersRound][index]!;
					return (
						<article
							key={role.key}
							className="flex items-center gap-3 rounded-container border bg-surface-default p-4 md:p-6 md:max-lg:last:col-span-2 md:max-lg:not-last:flex-col md:max-lg:not-last:items-start lg:flex-col lg:items-stretch lg:gap-4 lg:p-7"
						>
							<div className="flex items-center justify-between">
								<Icon className="size-10 shrink-0 rounded-control bg-brand-subtle p-2 text-brand-strong lg:size-12" />
								<span className="hidden rounded-full bg-surface-subtle px-3 py-1 type-caption lg:block">
									{
										[
											t('Learning', 'Học tập'),
											t('Teaching', 'Giảng dạy'),
											t('Support', 'Đồng hành'),
										][index]
									}
								</span>
							</div>
							<div>
								<h3 className="font-bold lg:type-h2">{role.badge}</h3>
								<p className="type-small text-text-subtle lg:hidden">
									{
										[
											t(
												'XP, streaks and skill maps.',
												'XP, chuỗi học, bản đồ kỹ năng.',
											),
											t(
												'AI Copilot, question bank and classes.',
												'Studio AI Copilot, ngân hàng câu hỏi, lớp học.',
											),
											t(
												'Link a child and receive weekly reports.',
												'Liên kết con và báo cáo tuần tự động.',
											),
										][index]
									}
								</p>
								<p className="mt-1 hidden text-text-subtle lg:block">
									{role.description}
								</p>
							</div>
							<ul className="mt-auto hidden space-y-2 border-t pt-4 lg:block">
								{groups[index]?.map((item) => (
									<li key={item} className="flex items-center gap-2 type-small">
										<Check size={16} className="text-brand-default" />
										{item}
									</li>
								))}
							</ul>
						</article>
					);
				})}
			</div>
		</section>
	);
}
