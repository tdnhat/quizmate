import { rememberChild, rememberedChild } from '@/shared/selected-child';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { ReportPanel, useDashboard, useLinks, forgetReports, lostAccess } from '@/features/family';
import { APP_ROUTES as R } from '@/config/app-routes';
import { formatPoints } from '@/lib/format';
import { localize as t } from '@/lib/language';
import { ChartLine, CheckCircle2 } from '@/shared/icons';
import { Avatar, AvatarFallback, AvatarImage } from '@/shared/ui/avatar';

import { Panel, Go, Mastery, QueryState, panel, row } from '../views/dashboard';

function getInitials(name: string): string {
	const parts = name.trim().split(/\s+/).filter(Boolean);
	if (parts.length >= 2) {
		return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
	}
	return (name.trim().slice(0, 2) || '?').toUpperCase();
}

export function ParentHome({ user }: { user: number }) {
	const { hash } = useLocation();
	const { children } = useLinks(user, true, false);
	const [selected, setSelected] = useState(() => rememberedChild(user));
	const [blocked, block] = useState<number>();
	const links = children.isError ? undefined : children.data;
	const child = links?.find((c) => c.studentId === selected) ?? links?.[0];
	const childId = child && blocked !== child.linkId ? child.studentId : undefined;
	useEffect(() => {
		if (links) rememberChild(user, childId);
	}, [user, childId, links]);
	return (
		<div id="progress" tabIndex={-1} className="scroll-mt-20 flex flex-col gap-4">
			<section className="flex flex-wrap items-center justify-between gap-3 rounded-container border border-brand-border bg-brand-subtle p-5 lg:p-7">
				<div className="space-y-2">
					<span className="rounded-full bg-surface px-3 py-1 type-caption font-bold text-brand-strong">
						{t('Parent workspace', 'Không gian phụ huynh')}
					</span>
					<h1 className="type-h1 text-brand-on-subtle">
						{t('Learn alongside your child', 'Đồng hành cùng con mỗi ngày')}
					</h1>
					<p className="hidden type-small text-text-secondary lg:block">
						{t(
							'Track learning and skills over the last seven days.',
							'Theo dõi tiến độ học tập và kỹ năng trong 7 ngày qua.',
						)}
					</p>
				</div>
				{child && (
					<div
						aria-label={t('Child', 'Chọn con')}
						role="group"
						className="flex min-w-0 flex-wrap gap-2 max-md:w-full"
					>
						{links?.map((c) => {
							const name = c.displayName || c.userName || '';
							return (
								<button
									type="button"
									key={c.linkId}
									onClick={() => setSelected(c.studentId)}
									aria-pressed={c.studentId === childId}
									className="flex min-h-14 items-center gap-3 max-md:flex-1 max-md:px-2 max-md:text-xs rounded-control border-2 border-transparent bg-surface px-4 py-2 type-small font-bold wrap-anywhere aria-pressed:border-brand-strong"
								>
									<Avatar className="max-md:hidden size-8 shrink-0">
										<AvatarImage src={c.avatarUrl || undefined} alt="" />
										<AvatarFallback className="bg-brand-subtle text-xs font-bold text-brand-strong">
											{getInitials(name)}
										</AvatarFallback>
									</Avatar>
									{name}
								</button>
							);
						})}
					</div>
				)}
				{links?.length === 0 && (
					<p id="skills" tabIndex={-1} className="scroll-mt-20">
						{t(
							'Link a child to see their progress and skills.',
							'Liên kết tài khoản của con để xem tiến độ và kỹ năng.',
						)}
					</p>
				)}
				<div className={child ? 'grid grid-cols-2 w-full gap-3 md:w-auto lg:hidden' : ''}>
					<Go primary={!child} to={childId ? R.family + '?childId=' + childId : R.family}>
						{t('Family', 'Gia đình')}
					</Go>
					{childId && (
						<Link
							className="flex min-h-11 items-center justify-center rounded-control bg-brand-strong px-4 type-small font-bold text-white"
							to="#weekly-reports"
						>
							{t('Reports', 'Báo cáo')}
						</Link>
					)}
				</div>
			</section>
			<QueryState query={children} />
			{child &&
				(blocked === child.linkId ? (
					<p role="alert">
						{t(
							'Report unavailable. Check family access.',
							'Không xem được báo cáo. Hãy kiểm tra liên kết gia đình.',
						)}
					</p>
				) : (
					<>
						<Report
							key={child.linkId}
							user={user}
							id={child.studentId}
							onDenied={block}
							link={child.linkId}
							section={hash}
						/>
						<section className="rounded-container border bg-surface p-5 max-lg:order-2">
							<ReportPanel
								key={'weekly-' + child.linkId}
								user={user}
								studentId={child.studentId}
								childrenList={[child]}
								summaryOnly
								block={(v) => {
									if (v) block(child.linkId);
								}}
							/>
						</section>
					</>
				))}
		</div>
	);
}
function Report({
	user,
	id,
	onDenied,
	link,
	section,
}: {
	user: number;
	id: number;
	onDenied: (id: number) => void;
	link: number;
	section: string;
}) {
	const query = useDashboard(user, id);
	const client = useQueryClient();
	const d = query.data;
	const invalid = !!d && (d.studentId !== id || d.skillMap.studentId !== id);
	const denied = invalid || lostAccess(query.error);
	useEffect(() => {
		if (denied) {
			onDenied(link);
			forgetReports(client, user);
		}
	}, [denied, client, user, onDenied, link]);
	const ready = !!d && !denied && !query.isError;
	useEffect(() => {
		if (ready && (section === '#skills' || section === '#weekly-reports')) {
			const el = document.getElementById(section.slice(1));
			el?.focus({ preventScroll: true });
			el?.scrollIntoView?.({ block: 'nearest' });
		}
	}, [ready, section]);
	if (denied)
		return (
			<p role="alert">
				{t(
					'Report unavailable. Check family access.',
					'Không xem được báo cáo. Hãy kiểm tra liên kết gia đình.',
				)}
			</p>
		);
	if (!d || query.isError) return <QueryState query={query} />;
	const metrics = [
		[
			t('Quizzes completed', 'Bài thi đã làm'),
			<>
				{d.quizzesCompletedLast7Days}
				<span className="ml-1 type-small font-semibold text-text-secondary">
					{t('quizzes', 'bài')}
				</span>
			</>,
			'text-brand-strong',
		],
		[
			t('Average rate', 'Tỷ lệ đạt trung bình'),
			d.quizzesCompletedLast7Days ? formatPoints(d.averagePassRateLast7Days) + '%' : '—',
			'text-success-foreground',
		],
		[
			t('Study time', 'Thời gian học'),
			d.studySecondsLast7Days >= 3600
				? Math.floor(d.studySecondsLast7Days / 3600) +
					t('h ', 'g ') +
					Math.floor((d.studySecondsLast7Days % 3600) / 60) +
					t('m', 'p')
				: Math.ceil(d.studySecondsLast7Days / 60) + t(' min', ' phút'),
			'text-text-default',
		],
		[
			t('Pending tasks', 'Bài tập chưa làm'),
			<>
				{d.pendingAssignmentsCount}
				<span className="ml-1 type-small font-semibold text-text-secondary">
					{t('tasks', 'bài')}
				</span>
			</>,
			'text-warning-foreground',
		],
	] as const;
	return (
		<div className="contents">
			<h2 className="sr-only">
				{d.displayName} · {t('Last 7 days', '7 ngày qua')}
			</h2>
			<dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
				{metrics.map(([label, value, color]) => (
					<div
						className={
							panel + ' flex flex-wrap items-center gap-3 lg:flex-nowrap lg:py-3'
						}
						key={label}
					>
						<div className="min-w-0 space-y-2 wrap-anywhere">
							<dt className="type-small text-text-secondary">{label}</dt>
							<dd className={'type-h2 lg:type-h1 ' + color}>{value}</dd>
						</div>
					</div>
				))}
			</dl>
			<div className="grid gap-6 lg:grid-cols-2 max-lg:order-3">
				<div className="grid min-w-0 content-start gap-4">
					<Panel title={t('Learning progress', 'Tiến độ học tập')} icon={CheckCircle2}>
						<p className={row}>
							{t('Assignments completed', 'Bài tập đã hoàn thành')}
							<strong>{d.assignmentsCompletedLast7Days}</strong>
						</p>
						<p className={row}>
							{t('Overall mastery', 'Mức độ thành thạo')}
							<strong className="font-mono tabular-nums">
								{d.skillMap.hasAttempts
									? formatPoints(d.skillMap.overallMastery) + '%'
									: '—'}
							</strong>
						</p>
						{d.skillMap.hasAttempts && (
							<div className="h-2 overflow-hidden rounded-full bg-surface-muted">
								<div
									className="h-full bg-success"
									style={{ width: d.skillMap.overallMastery + '%' }}
								/>
							</div>
						)}
						<Go to={R.family + '?childId=' + id}>{t('View reports', 'Xem báo cáo')}</Go>
					</Panel>
				</div>
				<div className="grid min-w-0 content-start gap-4">
					<Panel
						id="skills"
						title={t('Skill breakdown', 'Phân tích kỹ năng')}
						icon={ChartLine}
					>
						<div className="[&_strong]:font-mono [&_strong]:tabular-nums">
							<Mastery data={d.skillMap} />
						</div>
						{!d.skillMap.items.length && !d.skillMap.hasPendingAnalytics && (
							<p className="rounded-lg bg-surface-muted p-3 text-text-secondary">
								{t(
									'After a quiz with tagged questions, this panel shows mastery by topic.',
									'Khi con làm bài có câu hỏi gắn chủ đề, biểu đồ sẽ hiển thị mức độ thành thạo của từng chủ đề.',
								)}
							</p>
						)}
					</Panel>
				</div>
			</div>
		</div>
	);
}
