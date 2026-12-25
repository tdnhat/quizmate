import * as React from 'react';
import { KeyRound, Link2, Trash2, UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';
import { APP_ROUTES } from '@/config/routes';
import { PageTopbar } from '@/layouts/app-shell';
import { isApiError } from '@/shared/api/api-error';
import { useSession } from '@/shared/auth/use-session';
import { formatJoinCode, formatLocalDateTime } from '@/shared/lib/format';
import {
	Alert,
	Button,
	Card,
	ConfirmDialog,
	Dialog,
	DialogContent,
	EmptyState,
	FieldWrapper,
	Input,
	PageHeader,
	Skeleton,
	StatusBadge,
} from '@/shared/ui';
import {
	useAcceptInviteCodeMutation,
	useCreateInviteCodeMutation,
	useCreateManagedChildMutation,
	useLinkedChildrenQuery,
	useLinkedParentsQuery,
	useResetChildPasswordMutation,
	useRevokeFamilyLinkMutation,
	useUpgradeChildMutation,
	type FamilyInviteCodeResponse,
	type LinkedChildItem,
} from './personal.api';

export default function FamilyPage() {
	const { activeRole } = useSession();
	const isParent = activeRole === 'Parent' || activeRole === 'Admin';

	const [inviteCodeData, setInviteCodeData] = React.useState<FamilyInviteCodeResponse | null>(null);
	const [inviteOpen, setInviteOpen] = React.useState(false);
	const [acceptCode, setAcceptCode] = React.useState('');
	const [acceptError, setAcceptError] = React.useState<string | null>(null);

	const [createChildOpen, setCreateChildOpen] = React.useState(false);
	const [childName, setChildName] = React.useState('');
	const [childUsername, setChildUsername] = React.useState('');
	const [childPassword, setChildPassword] = React.useState('');
	const [childError, setChildError] = React.useState<string | null>(null);

	const [resetTarget, setResetTarget] = React.useState<LinkedChildItem | null>(null);
	const [resetPassword, setResetPassword] = React.useState('');

	const [upgradeTarget, setUpgradeTarget] = React.useState<LinkedChildItem | null>(null);
	const [upgradeEmail, setUpgradeEmail] = React.useState('');

	const [revokeTarget, setRevokeTarget] = React.useState<{ linkId: number; name: string } | null>(null);

	const { data: children = [], isLoading: childrenLoading } = useLinkedChildrenQuery(isParent);
	const { data: parents = [], isLoading: parentsLoading } = useLinkedParentsQuery(!isParent);

	const createInvite = useCreateInviteCodeMutation();
	const acceptInvite = useAcceptInviteCodeMutation();
	const createChild = useCreateManagedChildMutation();
	const revokeLink = useRevokeFamilyLinkMutation();
	const resetPasswordMutation = useResetChildPasswordMutation();
	const upgradeMutation = useUpgradeChildMutation();

	const handleGenerateInvite = () => {
		createInvite.mutate(undefined, {
			onSuccess: (data) => {
				setInviteCodeData(data);
				toast.success('Đã tạo mã mời liên kết');
			},
			onError: (err) => toast.error(isApiError(err) ? err.message : 'Không thể tạo mã mời'),
		});
	};

	const handleAcceptInvite = (event: React.FormEvent) => {
		event.preventDefault();
		setAcceptError(null);
		const normalized = formatJoinCode(acceptCode);
		if (normalized.length < 4) {
			setAcceptError('Vui lòng nhập mã mời hợp lệ.');
			return;
		}
		acceptInvite.mutate(normalized, {
			onSuccess: () => {
				setAcceptCode('');
				setInviteOpen(false);
				toast.success('Đã liên kết với phụ huynh');
			},
			onError: (err) => {
				setAcceptError(
					isApiError(err)
						? err.message
						: 'Mã mời không đúng, đã hết hạn hoặc tài khoản đã liên kết trước đó.',
				);
			},
		});
	};

	const handleCreateChild = (event: React.FormEvent) => {
		event.preventDefault();
		setChildError(null);
		createChild.mutate(
			{ displayName: childName.trim(), username: childUsername.trim(), password: childPassword },
			{
				onSuccess: () => {
					setCreateChildOpen(false);
					setChildName('');
					setChildUsername('');
					setChildPassword('');
					toast.success('Đã tạo tài khoản con');
				},
				onError: (err) => setChildError(isApiError(err) ? err.message : 'Không thể tạo tài khoản con.'),
			},
		);
	};

	return (
		<div className={isParent ? 'space-y-6' : 'mx-auto max-w-4xl space-y-6'}>
			{!isParent && (
				<PageTopbar items={[{ label: 'Trang chủ', to: APP_ROUTES.home }, { label: 'Gia đình & Phụ huynh' }]} />
			)}
			<PageHeader
				title={isParent ? 'Liên kết gia đình' : 'Gia đình & Phụ huynh'}
				description={
					isParent
						? 'Tạo mã mời liên kết hoặc quản lý tài khoản học tập của con'
						: 'Liên kết với phụ huynh để chia sẻ báo cáo tiến độ hàng tuần'
				}
				actions={
					isParent ? (
						<>
							<Button variant="secondary" onClick={handleGenerateInvite} isLoading={createInvite.isPending}>
								<Link2 className="size-4" aria-hidden="true" />
								<span>Tạo mã mời</span>
							</Button>
							<Button variant="primary" onClick={() => setCreateChildOpen(true)}>
								<UserPlus className="size-4" aria-hidden="true" />
								<span>Tạo tài khoản con</span>
							</Button>
						</>
					) : (
						<Button onClick={() => setInviteOpen(true)}><Link2 className="size-4" /> Nhập mã mời gia đình</Button>
					)
				}
			/>

			{isParent ? (
				<>
					{inviteCodeData && (
						<Card className="flex flex-wrap items-center justify-between gap-4 border-brand-default/35 p-5">
							<div>
								<p className="type-caption text-text-subtle">Mã mời liên kết gia đình</p>
								<p className="join-code-display mt-1 text-2xl font-extrabold text-brand-strong">
									{formatJoinCode(inviteCodeData.inviteCode)}
								</p>
								<p className="mt-1 type-caption text-text-muted">
									Hết hạn lúc {formatLocalDateTime(inviteCodeData.expiresAt)}
								</p>
							</div>
							<Button
								variant="secondary"
								onClick={() => {
									void navigator.clipboard?.writeText(formatJoinCode(inviteCodeData.inviteCode));
									toast.success('Đã sao chép mã mời');
								}}
							>
								Sao chép mã
							</Button>
						</Card>
					)}

					{childrenLoading ? (
						<Skeleton className="h-44 w-full" />
					) : children.length > 0 ? (
						<div className="grid grid-cols-1 gap-4 md:grid-cols-2">
							{children.map((child) => (
								<Card key={child.linkId} className="space-y-3 p-5">
									<div className="flex items-start justify-between gap-2">
										<div className="min-w-0">
											<p className="truncate font-display text-base font-bold text-text-default">
												{child.displayName}
											</p>
											<p className="type-caption text-text-muted">
												{child.email ?? child.userName ?? 'Tài khoản con'} · Liên kết {formatLocalDateTime(child.linkedAt)}
											</p>
										</div>
										<StatusBadge
											label={child.isManagedChild ? 'Tài khoản con' : 'Độc lập'}
											tone={child.isManagedChild ? 'info' : 'success'}
										/>
									</div>
									<div className="flex flex-wrap items-center gap-2 border-t border-border-subtle pt-3">
										{child.isManagedChild && (
											<>
												<Button
													variant="secondary"
													size="sm"
													onClick={() => setResetTarget(child)}
												>
													<KeyRound className="size-4" aria-hidden="true" />
													<span>Đặt lại mật khẩu</span>
												</Button>
												<Button
													variant="ghost"
													size="sm"
													onClick={() => setUpgradeTarget(child)}
												>
													Nâng cấp tài khoản
												</Button>
											</>
										)}
										<Button
											variant="danger"
											size="sm"
											onClick={() => setRevokeTarget({ linkId: child.linkId, name: child.displayName })}
										>
											<Trash2 className="size-4" aria-hidden="true" />
											<span>Gỡ liên kết</span>
										</Button>
									</div>
								</Card>
							))}
						</div>
					) : (
						<EmptyState
							variant="no-data"
							title="Chưa có tài khoản con nào được liên kết"
							description="Tạo mã mời gửi cho con hoặc tạo trực tiếp tài khoản con để bắt đầu theo dõi."
						/>
					)}
				</>
			) : (
				<>
					<Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
						<DialogContent title="Nhập mã mời gia đình" description="Nhập mã mời được hiển thị trong tài khoản Phụ huynh để kết nối hai tài khoản.">
							{acceptError && <Alert tone="danger">{acceptError}</Alert>}
							<form onSubmit={handleAcceptInvite} className="flex flex-wrap items-end gap-3">
								<FieldWrapper id="family-invite-input" label="Mã mời" className="min-w-[220px] flex-1">
									<Input
										autoFocus
										id="family-invite-input"
										value={acceptCode}
										onChange={(e) => setAcceptCode(e.target.value)}
										placeholder="Ví dụ: FAM9K2"
										className="join-code-display text-center"
									/>
								</FieldWrapper>
								<Button type="submit" variant="primary" isLoading={acceptInvite.isPending}>
									Xác nhận liên kết
								</Button>
							</form>
						</DialogContent>
					</Dialog>

					{parentsLoading ? (
						<Skeleton className="h-32 w-full rounded-hero" />
					) : parents.length > 0 ? (
						<div className="space-y-3">
							{parents.map((parent) => (
								<Card key={parent.linkId} variant="hero" className="flex flex-wrap items-center justify-between gap-4 p-6">
									<div className="flex min-w-0 items-center gap-4">
										<span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand-subtle font-display text-sm font-bold text-brand-strong">
											PH
										</span>
										<div className="min-w-0 space-y-1">
											<div className="flex flex-wrap items-center gap-2">
												<h2 className="type-h3 truncate text-text-default">{parent.displayName}</h2>
												<StatusBadge label="Đang liên kết" tone="success" />
											</div>
											<p className="type-caption font-normal text-text-muted">
												{parent.email ?? 'Phụ huynh'} · Liên kết {formatLocalDateTime(parent.linkedAt)}
											</p>
										</div>
									</div>
									<Button
										variant="danger-outline"
										size="sm"
										onClick={() => setRevokeTarget({ linkId: parent.linkId, name: parent.displayName })}
									>
										Gỡ liên kết
									</Button>
								</Card>
							))}
						</div>
					) : (
						<EmptyState
							variant="no-data"
							title="Chưa liên kết với phụ huynh nào"
							description="Chọn “Nhập mã mời gia đình” khi bạn muốn chia sẻ báo cáo học tập tuần."
						/>
					)}
				</>
			)}

			{/* Create Managed Child */}
			<Dialog open={createChildOpen} onOpenChange={setCreateChildOpen}>
				<DialogContent
					title="Tạo tài khoản con"
					description="Tài khoản được phụ huynh quản lý và có thể nâng cấp độc lập sau."
					footer={
						<>
							<Button variant="secondary" onClick={() => setCreateChildOpen(false)}>Hủy</Button>
							<Button type="submit" form="create-child-form" variant="primary" isLoading={createChild.isPending}>
								Tạo tài khoản
							</Button>
						</>
					}
				>
					<form id="create-child-form" onSubmit={handleCreateChild} className="space-y-4">
						{childError && <Alert tone="danger">{childError}</Alert>}
						<FieldWrapper id="child-display-name" label="Tên hiển thị" required>
							<Input id="child-display-name" value={childName} onChange={(e) => setChildName(e.target.value)} />
						</FieldWrapper>
						<FieldWrapper id="child-username" label="Tên đăng nhập" required>
							<Input id="child-username" value={childUsername} onChange={(e) => setChildUsername(e.target.value)} />
						</FieldWrapper>
						<FieldWrapper id="child-password" label="Mật khẩu" required>
							<Input id="child-password" type="password" value={childPassword} onChange={(e) => setChildPassword(e.target.value)} />
						</FieldWrapper>
					</form>
				</DialogContent>
			</Dialog>

			{/* Reset Managed Child Password */}
			<Dialog open={Boolean(resetTarget)} onOpenChange={(open) => !open && setResetTarget(null)}>
				<DialogContent
					size="sm"
					title="Đặt lại mật khẩu tài khoản con"
					description={resetTarget ? `Tạo mật khẩu mới cho ${resetTarget.displayName}.` : undefined}
					footer={
						<>
							<Button variant="secondary" onClick={() => setResetTarget(null)}>Hủy</Button>
							<Button
								variant="primary"
								isLoading={resetPasswordMutation.isPending}
								onClick={() => {
									if (!resetTarget || resetPassword.length < 8) return;
									resetPasswordMutation.mutate(
										{ studentId: resetTarget.studentId, newPassword: resetPassword },
										{
											onSuccess: () => {
												setResetTarget(null);
												setResetPassword('');
												toast.success('Đã đặt lại mật khẩu tài khoản con');
											},
										},
									);
								}}
							>
								Lưu mật khẩu mới
							</Button>
						</>
					}
				>
					<FieldWrapper id="reset-child-pw" label="Mật khẩu mới (tối thiểu 8 ký tự)" required>
						<Input id="reset-child-pw" type="password" value={resetPassword} onChange={(e) => setResetPassword(e.target.value)} />
					</FieldWrapper>
				</DialogContent>
			</Dialog>

			{/* Upgrade Managed Child */}
			<Dialog open={Boolean(upgradeTarget)} onOpenChange={(open) => !open && setUpgradeTarget(null)}>
				<DialogContent
					size="sm"
					title="Nâng cấp tài khoản con"
					description="Gửi liên kết xác nhận qua email để con tự đặt mật khẩu riêng."
					footer={
						<>
							<Button variant="secondary" onClick={() => setUpgradeTarget(null)}>Hủy</Button>
							<Button
								variant="primary"
								isLoading={upgradeMutation.isPending}
								onClick={() => {
									if (!upgradeTarget || !upgradeEmail.trim()) return;
									upgradeMutation.mutate(
										{ studentId: upgradeTarget.studentId, email: upgradeEmail.trim() },
										{
											onSuccess: () => {
												setUpgradeTarget(null);
												setUpgradeEmail('');
												toast.success('Đã gửi liên kết nâng cấp tài khoản');
											},
										},
									);
								}}
							>
								Gửi liên kết
							</Button>
						</>
					}
				>
					<FieldWrapper id="upgrade-child-email" label="Email của con" required>
						<Input id="upgrade-child-email" type="email" value={upgradeEmail} onChange={(e) => setUpgradeEmail(e.target.value)} />
					</FieldWrapper>
				</DialogContent>
			</Dialog>

			{/* Revoke Link ConfirmDialog */}
			<ConfirmDialog
				open={Boolean(revokeTarget)}
				onOpenChange={(open) => !open && setRevokeTarget(null)}
				title="Gỡ liên kết gia đình?"
				description={
					revokeTarget
						? `Liên kết với ${revokeTarget.name} sẽ bị ngắt. Báo cáo tuần sẽ không còn được chia sẻ.`
						: ''
				}
				confirmLabel="Gỡ liên kết"
				destructive
				isLoading={revokeLink.isPending}
				onConfirm={() => {
					if (!revokeTarget) return;
					revokeLink.mutate(revokeTarget.linkId, {
						onSuccess: () => {
							setRevokeTarget(null);
							toast.success('Đã gỡ liên kết gia đình');
						},
					});
				}}
			/>
		</div>
	);
}
