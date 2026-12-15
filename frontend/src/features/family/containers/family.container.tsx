import { RowActions } from '@/shared/ui/row-actions';
import { UI_MESSAGES } from '@/shared/ui/ui-messages.const';
import { EmptyState } from '@/shared/ui/empty-state';
import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { formatDateTime } from '@/lib/format';
import { getApiErrorMessage } from '@/shared/api/api-error';
import { hasRole, isAdmin } from '@/shared/auth/permissions';
import { useSession } from '@/shared/auth/use-session';
import { notify } from '@/shared/notify';
import { Button } from '@/shared/ui/button';
import { PageHeader } from '@/shared/ui/page-header';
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
function Family({ user, parent, student, managed }: {
	user: number;
	parent: boolean;
	student: boolean;
	managed: boolean;
}) {
	const { children, parents } = useLinks(user, parent, student);
	const invite = useInvite();
	const [action, set] = useState<ActionDialog>();
	const [selected, select] = useState<FamilyLinkResponse>();
	const revoke = useRevoke(user);
	const rows = children.isError ? undefined : children.data;
	const adults = parents.isError ? undefined : parents.data;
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
		!managed && selected &&
		[...(rows ?? []), ...(adults ?? [])].find(
			(p) => p.linkId === selected.linkId && p.linkType !== 'ManagedChild' && !('studentId' in p && p.isManagedChild),
		);
	const unlink = (person: FamilyLinkResponse) => {
		revoke.reset();
		select(person);
	};
	return (
		<div className="page-data space-y-7">
			<PageHeader title={M.title} />
			{parent && (
				<section aria-labelledby="family-children" className="min-w-0 space-y-4">
					<div className="flex flex-wrap items-center justify-between gap-3">
						<h2 id="family-children" className="text-lg font-semibold">
							{M.children}
						</h2>
						<div className="grid w-full gap-2 sm:flex sm:w-auto sm:flex-wrap [&_button]:min-h-11">
							<Button
								variant="outline"
								disabled={invite.isPending}
								onClick={() => invite.mutate()}
							>
								{M.invite}
							</Button>
							<Button onClick={() => set({ kind: 'create' })}>{M.create}</Button>
						</div>
					</div>
					{invite.error && <p role="alert">{getApiErrorMessage(invite.error)}</p>}
					{invite.data && (
						<div
							role="status"
							className="space-y-1 rounded-md border border-border-default p-4"
						>
							<p>{M.share}</p>
							<code className="select-all wrap-anywhere font-mono text-2xl font-semibold tracking-wider">
								{invite.data.inviteCode}
							</code>
							<p>
								{M.expires} {formatDateTime(invite.data.expiresAt)}
							</p>
							<Button variant="outline" onClick={() => invite.reset()}>
								{M.close}
							</Button>
						</div>
					)}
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
							<Links people={rows} unlink={managed ? undefined : unlink} edit={set} />
							<Reports
								key={rows.map((c) => c.linkId).join('-')}
								user={user}
								childrenList={rows}
							/>
						</>
					)}
				</section>
			)}
			{student && (
				<section
					aria-labelledby="family-parents"
					className="min-w-0 space-y-4 border-t border-border-default pt-6 first-of-type:border-0 first-of-type:pt-0"
				>
					<div className="flex flex-wrap items-center justify-between gap-3">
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
					{parents.isError ? (
						<LoadError
							mode="inline"
							message={getApiErrorMessage(parents.error)}
							onRetry={refresh}
						/>
					) : !adults ? (
						<Skeleton className="h-24" />
					) : !adults.length ? (
						<EmptyState
							variant="none-yet"
							title={M.noParents}
							description={M.parentsHint}
							layout="inline"
						/>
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
function Links({
	people,
	unlink,
	edit,
}: {
	people: (LinkedChildResponse | LinkedParentResponse)[];
	unlink?: (p: FamilyLinkResponse) => void;
	edit?: (a: ActionDialog) => void;
}) {
	return (
		<ul className="divide-y divide-border-default">
			{people.map((p) => (
				<li
					key={p.linkId}
					className="flex flex-wrap items-center justify-between gap-3 py-4"
				>
					<div className="min-w-0 break-words">
						<h3 className="font-semibold">{p.displayName || p.userName}</h3>
						<p className="text-sm text-text-secondary">
							@{p.userName}
							{p.linkedAt && ' · ' + formatDateTime(p.linkedAt)}
						</p>
						{p.linkType === 'ManagedChild' && <p className="text-sm">{M.protected}</p>}
					</div>
					{p.linkType === 'ManagedChild' || ('studentId' in p && p.isManagedChild) ? (
						edit &&
						p.linkType === 'ManagedChild' &&
						'studentId' in p &&
						p.isManagedChild && (
							<RowActions
								ariaLabel={UI_MESSAGES.common.actionsFor(p.displayName || p.userName)}
								items={[
									{ key: 'reset', label: M.reset, onSelect: () => edit({ kind: 'reset', child: p }) },
									{ key: 'upgrade', label: M.upgrade, onSelect: () => edit({ kind: 'upgrade', child: p }) },
								]}
							/>
						)
					) : unlink && (
						<RowActions
							ariaLabel={UI_MESSAGES.common.actionsFor(p.displayName || p.userName)}
							items={[{
								key: 'unlink', label: M.unlink, tone: 'danger',
								onSelect: () => unlink(p),
							}]}
						/>
					)}
				</li>
			))}
		</ul>
	);
}
