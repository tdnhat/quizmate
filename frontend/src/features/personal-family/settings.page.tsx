import * as React from 'react';
import { LogOut } from 'lucide-react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { isApiError } from '@/shared/api/api-error';
import { useSession } from '@/shared/auth/use-session';
import { ROLE_META, type AppRole } from '@/shared/constants/enums';
import { cn } from '@/shared/lib/cn';
import { Alert, Button, Card, FieldWrapper, Input, PageHeader, StatusBadge } from '@/shared/ui';
import { useChangePasswordMutation, useUpdateProfileMutation } from './personal.api';

export default function SettingsPage() {
	const { user, activeRole, availableRoles, switchRole, clearSession } = useSession();
	const navigate = useNavigate();

	const [displayName, setDisplayName] = React.useState(user?.displayName ?? '');
	const [phoneNumber, setPhoneNumber] = React.useState(user?.phoneNumber ?? '');
	const [profileError, setProfileError] = React.useState<string | null>(null);

	const [currentPassword, setCurrentPassword] = React.useState('');
	const [newPassword, setNewPassword] = React.useState('');
	const [confirmNewPassword, setConfirmNewPassword] = React.useState('');
	const [passwordError, setPasswordError] = React.useState<string | null>(null);

	React.useEffect(() => {
		if (user) {
			setDisplayName(user.displayName);
			setPhoneNumber(user.phoneNumber ?? '');
		}
	}, [user]);

	const profileMutation = useUpdateProfileMutation();
	const passwordMutation = useChangePasswordMutation();

	const handleSaveProfile = (event: React.FormEvent) => {
		event.preventDefault();
		setProfileError(null);
		if (!displayName.trim()) {
			setProfileError('Tên hiển thị không được để trống.');
			return;
		}
		profileMutation.mutate(
			{ displayName: displayName.trim(), phoneNumber: phoneNumber.trim() || null },
			{
				onSuccess: () => toast.success('Đã lưu thông tin cá nhân'),
				onError: (err) => setProfileError(isApiError(err) ? err.message : 'Không thể cập nhật hồ sơ.'),
			},
		);
	};

	const handleChangePassword = (event: React.FormEvent) => {
		event.preventDefault();
		setPasswordError(null);
		if (newPassword.length < 8) {
			setPasswordError('Mật khẩu mới phải có ít nhất 8 ký tự.');
			return;
		}
		if (newPassword !== confirmNewPassword) {
			setPasswordError('Mật khẩu xác nhận không khớp.');
			return;
		}
		passwordMutation.mutate(
			{ currentPassword, newPassword, confirmPassword: confirmNewPassword },
			{
				onSuccess: () => {
					setCurrentPassword('');
					setNewPassword('');
					setConfirmNewPassword('');
					toast.success('Đã đổi mật khẩu');
				},
				onError: (err) => setPasswordError(isApiError(err) ? err.message : 'Không thể đổi mật khẩu.'),
			},
		);
	};

	const handleRoleSwitch = (role: AppRole) => {
		if (role === activeRole) return;
		void switchRole(role).then(() => {
			toast.success(`Đã chuyển sang vai trò ${ROLE_META[role].label}`);
			navigate(APP_ROUTES.home);
		}).catch(() => {
			toast.error('Chưa chuyển được vai trò. Hãy thử lại.');
		});
	};

	const handleSignOut = () => {
		clearSession();
		navigate(APP_ROUTES.login, { replace: true });
	};

	return (
		<div className="mx-auto max-w-3xl space-y-6">
			<PageHeader
				title={activeRole === 'Student' ? 'Cài đặt hồ sơ cá nhân' : 'Cài đặt hồ sơ'}
				description="Quản lý thông tin tài khoản, bảo mật và vai trò sử dụng"
			/>

			{activeRole === 'Student' && (
				<Card className="flex items-center gap-4 p-5">
					<span aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-full bg-brand-default text-lg font-bold text-on-brand-default">
						{user?.displayName?.trim().split(/\s+/).slice(-2).map((word) => word[0]).join('').toUpperCase() || 'HS'}
					</span>
					<div className="min-w-0">
						<h2 className="type-h3 truncate">{user?.displayName}</h2>
						<p className="text-sm text-text-subtle">{ROLE_META[activeRole].label}</p>
					</div>
				</Card>
			)}
			{/* Section 05.06: Role switcher (interactive when >=2 roles, static badge when 1 role) */}
			<Card className="space-y-3 p-5">
				<div className="flex items-center justify-between gap-2">
					<div>
						<h2 className="type-h3 text-text-default">Vai trò sử dụng</h2>
						<p className="type-caption text-text-muted">
							{availableRoles.length >= 2
								? 'Chạm để đổi nhanh không gian làm việc'
								: 'Vai trò hiện tại của tài khoản'}
						</p>
					</div>
					{availableRoles.length < 2 && (
						<StatusBadge label={ROLE_META[activeRole].label} tone="info" />
					)}
				</div>
				{availableRoles.length >= 2 && (
					<div className="flex flex-wrap gap-2 pt-1">
						{availableRoles.map((role) => (
							<button
								key={role}
								type="button"
								onClick={() => handleRoleSwitch(role)}
								aria-pressed={role === activeRole}
								className={cn(
									'min-h-[44px] rounded-control border px-4 text-sm font-medium transition-colors cursor-pointer',
									role === activeRole
										? 'border-brand-default bg-brand-subtle text-on-brand-subtle font-semibold'
										: 'border-border-control bg-surface-default text-text-subtle hover:bg-surface-subtle',
								)}
							>
								{ROLE_META[role].label}
							</button>
						))}
					</div>
				)}
			</Card>

			{/* Personal info */}
			<Card className="space-y-4 p-5">
				<h2 className="type-h3 text-text-default">Thông tin cá nhân</h2>
				{profileError && <Alert tone="danger">{profileError}</Alert>}
				<form onSubmit={handleSaveProfile} className="space-y-4">
					<FieldWrapper id="settings-name" label="Tên hiển thị" required>
						<Input
							id="settings-name"
							value={displayName}
							onChange={(e) => setDisplayName(e.target.value)}
						/>
					</FieldWrapper>
					<FieldWrapper id="settings-phone" label="Số điện thoại">
						<Input
							id="settings-phone"
							value={phoneNumber}
							onChange={(e) => setPhoneNumber(e.target.value)}
							placeholder="Không bắt buộc"
						/>
					</FieldWrapper>
					<div className="flex justify-end">
						<Button type="submit" variant="primary" isLoading={profileMutation.isPending}>
							Lưu thông tin
						</Button>
					</div>
				</form>
			</Card>

			{/* Change password */}
			<Card className="space-y-4 p-5">
				<h2 className="type-h3 text-text-default">Đổi mật khẩu</h2>
				{passwordError && <Alert tone="danger">{passwordError}</Alert>}
				<form onSubmit={handleChangePassword} className="space-y-4">
					<FieldWrapper id="pw-current" label="Mật khẩu hiện tại" required>
						<Input
							id="pw-current"
							type="password"
							autoComplete="current-password"
							value={currentPassword}
							onChange={(e) => setCurrentPassword(e.target.value)}
						/>
					</FieldWrapper>
					<FieldWrapper id="pw-new" label="Mật khẩu mới" required>
						<Input
							id="pw-new"
							type="password"
							autoComplete="new-password"
							value={newPassword}
							onChange={(e) => setNewPassword(e.target.value)}
						/>
					</FieldWrapper>
					<FieldWrapper id="pw-confirm" label="Xác nhận mật khẩu mới" required>
						<Input
							id="pw-confirm"
							type="password"
							autoComplete="new-password"
							value={confirmNewPassword}
							onChange={(e) => setConfirmNewPassword(e.target.value)}
						/>
					</FieldWrapper>
					<div className="flex justify-end">
						<Button type="submit" variant="secondary" isLoading={passwordMutation.isPending}>
							Cập nhật mật khẩu
						</Button>
					</div>
				</form>
			</Card>

			{/* Sign out */}
			<Card className="flex items-center justify-between gap-4 p-5">
				<div>
					<h2 className="type-h3 text-text-default">Đăng xuất</h2>
					<p className="type-caption text-text-muted">Kết thúc phiên đăng nhập trên thiết bị này</p>
				</div>
				<Button variant="danger" onClick={handleSignOut}>
					<LogOut className="size-4" aria-hidden="true" />
					<span>Đăng xuất</span>
				</Button>
			</Card>
		</div>
	);
}
