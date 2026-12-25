import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { APP_ROUTES } from '@/config/routes';
import { isApiError } from '@/shared/api/api-error';
import { useSession } from '@/shared/auth/use-session';
import type { AppRole } from '@/shared/constants/enums';
import { cn } from '@/shared/lib/cn';
import { Alert, BrandLogo, Button, Card, FieldWrapper, Input } from '@/shared/ui';
import { registerApi } from './auth.api';

type RegisterRole = Exclude<AppRole, 'Admin'>;

const ROLE_OPTIONS: Array<{ value: RegisterRole; label: string; hint: string }> = [
	{ value: 'Student', label: 'Học sinh', hint: 'Luyện đề & Arcade' },
	{ value: 'Teacher', label: 'Giáo viên', hint: 'Lớp học & Studio' },
	{ value: 'Parent', label: 'Phụ huynh', hint: 'Theo dõi con học' },
];

const registerSchema = z
	.object({
		username: z
			.string()
			.trim()
			.min(3, 'Tên đăng nhập phải có ít nhất 3 ký tự')
			.regex(/^[a-zA-Z0-9._-]+$/, 'Chỉ dùng chữ, số, dấu chấm, gạch ngang hoặc gạch dưới'),
		email: z.string().trim().email('Email không hợp lệ'),
		password: z.string().min(8, 'Mật khẩu phải có ít nhất 8 ký tự'),
		confirmPassword: z.string().min(8, 'Vui lòng xác nhận mật khẩu'),
	})
	.refine((data) => data.password === data.confirmPassword, {
		message: 'Mật khẩu xác nhận không khớp',
		path: ['confirmPassword'],
	});

type RegisterFormValues = z.infer<typeof registerSchema>;

/**
 * 01.07–01.09: Strictly 1-column centered layout across Desktop (1440), Tablet (834), and Mobile (390)
 * per docs/design-system/light-cyan.md.
 */
export default function RegisterPage() {
	const [selectedRoles, setSelectedRoles] = React.useState<RegisterRole[]>(['Student']);
	const [defaultRole, setDefaultRole] = React.useState<RegisterRole>('Student');
	const [formError, setFormError] = React.useState<string | null>(null);
	const { setSession } = useSession();
	const navigate = useNavigate();

	const {
		register,
		handleSubmit,
		setError,
		formState: { errors },
	} = useForm<RegisterFormValues>({
		resolver: zodResolver(registerSchema),
		defaultValues: { username: '', email: '', password: '', confirmPassword: '' },
	});

	const toggleRole = (role: RegisterRole) => {
		setSelectedRoles((prev) => {
			if (prev.includes(role)) {
				if (prev.length === 1) return prev;
				const next = prev.filter((item) => item !== role);
				if (defaultRole === role) setDefaultRole(next[0]!);
				return next;
			}
			return [...prev, role];
		});
	};

	const mutation = useMutation({
		mutationFn: registerApi,
		onSuccess: (data) => {
			if (data.token && data.user) {
				setSession(data.token, data.user);
				navigate(
					selectedRoles.includes('Student') && defaultRole === 'Student'
						? APP_ROUTES.onboarding
						: APP_ROUTES.home,
					{ replace: true },
				);
			} else {
				navigate(APP_ROUTES.login, { replace: true });
			}
		},
		onError: (err) => {
			if (isApiError(err)) {
				if (err.code === 'DuplicateEmail') {
					setError('email', { message: 'Email này đã được đăng ký' });
					return;
				}
				if (err.code === 'DuplicateUserName') {
					setError('username', { message: 'Tên đăng nhập này đã được sử dụng' });
					return;
				}
				setFormError(err.message);
			} else {
				setFormError('Không thể đăng ký lúc này. Vui lòng thử lại.');
			}
		},
	});

	const onSubmit = (values: RegisterFormValues) => {
		setFormError(null);
		mutation.mutate({
			...values,
			personas: selectedRoles,
			defaultPersona: defaultRole,
			preferredLocale: 'vi-VN',
		});
	};

	return (
		<div className="flex min-h-dvh flex-col items-center justify-center px-4 py-10">
			<div className="w-full max-w-[480px] space-y-6">
				<div className="flex justify-center">
					<Link to={APP_ROUTES.landing}>
						<BrandLogo />
					</Link>
				</div>

				<Card className="space-y-5 p-6 sm:p-7">
					<div className="space-y-1 text-center">
						<h1 className="type-h1 text-text-default">Đăng ký tài khoản</h1>
						<p className="text-sm text-text-subtle">
							Chọn vai trò phù hợp — bạn có thể thêm vai trò khác sau
						</p>
					</div>

					{formError && (
						<Alert tone="danger" title="Không thể tạo tài khoản">
							{formError}
						</Alert>
					)}

					<form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
						<fieldset className="space-y-2">
							<legend className="text-sm font-medium text-text-default">
								Vai trò sử dụng <span className="text-danger-foreground">*</span>
							</legend>
							<div className="grid grid-cols-3 gap-2">
								{ROLE_OPTIONS.map((option) => {
									const active = selectedRoles.includes(option.value);
									return (
										<button
											key={option.value}
											type="button"
											onClick={() => toggleRole(option.value)}
											aria-pressed={active}
											className={cn(
												'flex min-h-[60px] flex-col items-center justify-center rounded-control border px-2 py-2 text-center transition-colors cursor-pointer',
												active
													? 'border-brand-default bg-brand-subtle text-on-brand-subtle'
													: 'border-border-control bg-surface-default text-text-subtle hover:bg-surface-subtle',
											)}
										>
											<span className="text-xs font-semibold">{option.label}</span>
											<span className="mt-0.5 text-[11px] opacity-80">{option.hint}</span>
										</button>
									);
								})}
							</div>
						</fieldset>

						<FieldWrapper id="reg-username" label="Tên đăng nhập" required error={errors.username?.message}>
							<Input
								id="reg-username"
								autoComplete="username"
								placeholder="Ví dụ: minh.anh.8a"
								error={Boolean(errors.username)}
								{...register('username')}
							/>
						</FieldWrapper>

						<FieldWrapper id="reg-email" label="Email" required error={errors.email?.message}>
							<Input
								id="reg-email"
								type="email"
								autoComplete="email"
								placeholder="ban@example.com"
								error={Boolean(errors.email)}
								{...register('email')}
							/>
						</FieldWrapper>

						<FieldWrapper id="reg-password" label="Mật khẩu" required error={errors.password?.message}>
							<Input
								id="reg-password"
								type="password"
								autoComplete="new-password"
								placeholder="Tối thiểu 8 ký tự"
								error={Boolean(errors.password)}
								{...register('password')}
							/>
						</FieldWrapper>

						<FieldWrapper
							id="reg-confirm"
							label="Xác nhận mật khẩu"
							required
							error={errors.confirmPassword?.message}
						>
							<Input
								id="reg-confirm"
								type="password"
								autoComplete="new-password"
								placeholder="Nhập lại mật khẩu"
								error={Boolean(errors.confirmPassword)}
								{...register('confirmPassword')}
							/>
						</FieldWrapper>

						<Button
							type="submit"
							variant="primary"
							size="lg"
							className="w-full"
							isLoading={mutation.isPending}
						>
							Tạo tài khoản
						</Button>
					</form>

					<p className="text-center text-sm text-text-subtle">
						Đã có tài khoản?{' '}
						<Link to={APP_ROUTES.login} className="font-semibold text-brand-strong hover:underline">
							Đăng nhập
						</Link>
					</p>
				</Card>
			</div>
		</div>
	);
}
