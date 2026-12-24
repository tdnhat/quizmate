import { localize as t } from '@/lib/language';
import { EmptyState } from '@/shared/ui/empty-state';
import { useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { formatDateTime } from '@/lib/format';
import { getApiErrorMessage } from '@/shared/api/api-error';
import { hasRole, isAdmin } from '@/shared/auth/permissions';
import { useSession } from '@/shared/auth/use-session';
import { Users } from '@/shared/icons';
import { notify } from '@/shared/notify';
import { Avatar, AvatarFallback, AvatarImage } from '@/shared/ui/avatar';
import { Button } from '@/shared/ui/button';

import { LoadError } from '@/shared/ui/load-error';
import { Skeleton } from '@/shared/ui/skeleton';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { M } from '../configurations/messages.const';
import { useLinks, useInvite, useRevoke } from '../hooks/family.queries';
import type {
	FamilyLinkResponse,
	LinkedChildResponse,
	LinkedParentResponse,
} from '../models/response/family-link.response';
import { FamilyAction, type ActionDialog } from './family-action.container';
import { Reports } from './reports.container';

export default function FamilyContainer() {
	const { user } = useSession();
	const parent = isAdmin(user) || hasRole(user, 'Parent');
	const student = isAdmin(user) || hasRole(user, 'Student');
	if (!user || (!parent && !student)) return <Navigate replace to={APP_ROUTES.forbidden} />;
	return (
		<Family
			key={user.id + '-' + parent + '-' + student}
			user={user.id}
			parent={parent}
			student={student}
			managed={!!user.isManagedChild}
		/>
	);
}
function Family({
	user,
	parent,
	student,
	managed,
}: {
	user: number;
	parent: boolean;
	student: boolean;
	managed: boolean;
}) {
	const { children, parents } = useLinks(user, parent, student);
	const invite = useInvite();
	const [params] = useSearchParams();
	const [action, set] = useState<ActionDialog>();
	const [selected, select] = useState<FamilyLinkResponse>();
	const revoke = useRevoke(user);
	const rows = children.isError ? undefined : children.data;
	const adults = parents.isError ? undefined : parents.data;
	const rawDigest = Number(params.get('digestId'));
	const hasDigest = Number.isInteger(rawDigest) && rawDigest > 0 && rawDigest <= 2147483647;
	const requestedChild = hasDigest ? null : params.get('childId');
	const selectedChildId = rows?.find((c) => c.studentId === Number(requestedChild))?.studentId;
	const refresh = () => {
		if (parent) void children.refetch();
		if (student) void parents.refetch();
	};
	const current = action?.child
		? rows?.find(
				(c) =>
					c.linkId === action.child?.linkId &&
					c.linkType === 'ManagedChild' &&
					c.isManagedChild,
			)
		: undefined;
	const target =
		!managed &&
		selected &&
		[...(rows ?? []), ...(adults ?? [])].find(
			(p) =>
				p.linkId === selected.linkId &&
				p.linkType !== 'ManagedChild' &&
				!('studentId' in p && p.isManagedChild),
		);
	const unlink = (person: FamilyLinkResponse) => {
		revoke.reset();
		select(person);
	};
	return (
		<div className="page-data space-y-7">
			<header className="flex flex-wrap items-center justify-between gap-3">
				<div className="space-y-1">
					<h1 className="type-h1">
						{parent
							? t('Family links', 'Liên kết gia đình')
							: t('Student family', 'Gia đình học sinh')}
					</h1>
					<p className="type-small text-text-secondary max-lg:hidden">
						{parent
							? t(
									'Link a child to follow their progress each week.',
									'Liên kết tài khoản của con để theo dõi tiến độ học tập mỗi tuần.',
								)
							: t(
									'Manage linked parents or accept an invitation.',
									'Quản lý liên kết phụ huynh hoặc nhập mã mời gia đình.',
								)}
					</p>
				</div>
				{parent ? (
					<Button onClick={() => set({ kind: 'create' })}>
						<span className="max-sm:hidden">{M.create}</span>
						<span className="sm:hidden">{t('Add child', 'Tạo tài khoản')}</span>
					</Button>
				) : (
					<Button onClick={() => set({ kind: 'accept' })}>
						{t('Enter invite code', 'Nhập mã mời')}
					</Button>
				)}
			</header>
			{parent && (
				<section
					aria-labelledby="family-children"
					className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
				>
					<div className="min-w-0 space-y-5">
						<div className="space-y-3 rounded-container border border-brand-border bg-brand-subtle p-5">
							<div className="flex flex-wrap items-center justify-between gap-2">
								<h2 className="type-h3">{t('Family code', 'Mã mời liên kết')}</h2>
								<Button
									variant="outline"
									size="sm"
									disabled={invite.isPending}
									onClick={() => invite.mutate()}
								>
									{M.invite}
								</Button>
							</div>
							{invite.error && <p role="alert">{getApiErrorMessage(invite.error)}</p>}
							{invite.data && (
								<div
									role="status"
									className="flex flex-wrap items-center gap-2 rounded-control bg-surface p-3 type-small [&>p]:w-full"
								>
									<p>{M.share}</p>
									<code className="select-all wrap-anywhere font-mono text-xl text-brand-strong font-semibold tracking-wider">
										{invite.data.inviteCode}
									</code>
									<p>
										{M.expires} {formatDateTime(invite.data.expiresAt)}
									</p>
									<Button
										variant="outline"
										onClick={async () => {
											if (!invite.data) return;
											try {
												await navigator.clipboard.writeText(
													invite.data.inviteCode,
												);
												notify.success(t('Copied', 'Đã sao chép'));
											} catch {
												notify.error(
													t(
														'Select and copy the code manually.',
														'Hãy chọn mã và sao chép thủ công.',
													),
												);
											}
										}}
									>
										{t('Copy', 'Sao chép')}
									</Button>{' '}
									<Button variant="outline" onClick={() => invite.reset()}>
										{M.close}
									</Button>
								</div>
							)}
						</div>
						<div className="space-y-4 lg:rounded-container lg:border lg:bg-surface lg:p-5">
							<h2 id="family-children" className="type-h3">
								{t('Linked accounts', 'Tài khoản đã liên kết')}
								{rows && ' (' + rows.length + ')'}
							</h2>
							{children.isError ? (
								<LoadError
									mode="inline"
									message={getApiErrorMessage(children.error)}
									onRetry={refresh}
								/>
							) : !rows ? (
								<Skeleton className="h-32" />
							) : !rows.length ? (
								<EmptyState
									variant="none-yet"
									title={M.noChildren}
									description={M.childrenHint}
									layout="inline"
								/>
							) : (
								<>
									<Links
										people={rows}
										selectedId={selectedChildId}
										unlink={managed ? undefined : unlink}
										edit={set}
									/>
								</>
							)}
						</div>
					</div>
					{!children.isError && rows && rows.length > 0 && (
						<div className="min-w-0 rounded-container border border-border-default bg-surface p-5">
							<Reports
								key={rows.map((c) => c.linkId).join('-')}
								user={user}
								childrenList={rows}
							/>
						</div>
					)}
				</section>
			)}
			{student && (
				<section
					aria-labelledby="family-parents"
					className="min-w-0 space-y-4 border-t border-border-default pt-6 first-of-type:border-0 first-of-type:pt-0"
				>
					{parent ? (
						<div className={'flex flex-wrap items-center justify-between gap-3'}>
							<h2 id="family-parents" className="text-lg font-semibold">
								{M.parents}
							</h2>
							<Button
								className="min-h-11 w-full sm:w-auto"
								onClick={() => set({ kind: 'accept' })}
							>
								{M.accept}
							</Button>
						</div>
					) : (
						<h2 id="family-parents" className="sr-only">
							{M.parents}
						</h2>
					)}
					{parents.isError ? (
						<LoadError
							mode="inline"
							message={getApiErrorMessage(parents.error)}
							onRetry={refresh}
						/>
					) : !adults ? (
						<Skeleton className="h-24" />
					) : !adults.length ? (
						<div className="flex flex-col items-center justify-center rounded-container border-2 border-dashed border-border-control bg-surface px-6 py-12 text-center">
							<div
								aria-hidden="true"
								className="mb-4 grid size-14 place-items-center rounded-full bg-brand-subtle text-brand-strong"
							>
								<Users className="size-7" />
							</div>
							<h3 className="type-h3 text-text-primary">{M.noParents}</h3>
							<p className="mt-2 max-w-md type-small text-text-secondary">
								{M.parentsHint}
							</p>
							<Button
								className="mt-5 min-h-11"
								onClick={() => set({ kind: 'accept' })}
							>
								{t('Enter invite code', 'Nhập mã mời')}
							</Button>
						</div>
					) : (
						<Links people={adults} unlink={managed ? undefined : unlink} />
					)}
				</section>
			)}
			{action && (!action.child || current) && (
				<FamilyAction user={user} action={action} close={() => set(undefined)} />
			)}
			{target && (
				<ConfirmDialog
					open
					title={M.unlinkTitle(target.displayName || target.userName)}
					message={M.unlinkHint}
					errorMessage={revoke.error ? getApiErrorMessage(revoke.error) : undefined}
					confirmText={M.unlink}
					tone="danger"
					onOpenChange={(o) => {
						if (!o) select(undefined);
					}}
					onConfirm={async () => {
						await revoke.mutateAsync(target.linkId);
						notify.success(M.removed);
						select(undefined);
					}}
				/>
			)}
		</div>
	);
}
function getInitials(name: string): string {
	const parts = name.trim().split(/\s+/).filter(Boolean);
	if (parts.length >= 2) {
		return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
	}
	return (name.trim().slice(0, 2) || '?').toUpperCase();
}
function Links({
	people,
	selectedId,
	unlink,
	edit,
}: {
	people: (LinkedChildResponse | LinkedParentResponse)[];
	selectedId?: number;
	unlink?: (p: FamilyLinkResponse) => void;
	edit?: (a: ActionDialog) => void;
}) {
	return (
		<ul className="grid gap-3 sm:max-lg:grid-cols-2 [&>li:only-child]:col-span-full">
			{people.map((p) => {
				const name = p.displayName || p.userName;
				const isViewing =
					selectedId !== undefined && 'studentId' in p && p.studentId === selectedId;
				return (
					<li
						key={p.linkId}
						className={
							'flex flex-wrap items-center gap-3 rounded-container p-4 ' +
							(isViewing
								? 'border-2 border-brand-strong bg-brand-subtle/40'
								: 'border bg-surface')
						}
					>
						<Avatar className="size-11 shrink-0">
							<AvatarImage src={p.avatarUrl || undefined} alt="" />
							<AvatarFallback className="bg-brand-subtle font-bold text-brand-strong">
								{getInitials(name)}
							</AvatarFallback>
						</Avatar>
						<div className="min-w-0 flex-1 basis-32 wrap-anywhere">
							<div className="flex flex-wrap items-center gap-2">
								<h3 className="font-semibold">{name}</h3>
								{isViewing && (
									<span className="shrink-0 rounded-full bg-brand-strong px-2 py-0.5 type-caption text-white">
										{t('Viewing', 'Đang xem')}
									</span>
								)}
							</div>
							<p className="type-caption text-text-secondary">
								@{p.userName}
								{p.linkedAt && ' · ' + formatDateTime(p.linkedAt)}
							</p>
							{p.linkType === 'ManagedChild' && (
								<p className="type-caption">{M.protected}</p>
							)}
						</div>
						{p.linkType === 'ManagedChild' || ('studentId' in p && p.isManagedChild)
							? edit &&
								p.linkType === 'ManagedChild' &&
								'studentId' in p &&
								p.isManagedChild && (
									<div className="flex flex-wrap justify-end gap-2 w-full">
										<Button
											size="sm"
											variant="outline"
											onClick={() => edit({ kind: 'reset', child: p })}
										>
											{M.reset}
										</Button>
										<Button
											size="sm"
											variant="outline"
											onClick={() => edit({ kind: 'upgrade', child: p })}
										>
											{M.upgrade}
										</Button>
									</div>
								)
							: unlink && (
									<Button
										size="sm"
										variant="outline"
										className="border-danger text-danger"
										onClick={() => unlink(p)}
									>
										{M.unlink}
									</Button>
								)}
					</li>
				);
			})}
		</ul>
	);
}
