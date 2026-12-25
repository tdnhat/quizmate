import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Eye, EyeOff } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { APP_ROUTES } from '@/config/routes';
import { isApiError } from '@/shared/api/api-error';
import { useSession } from '@/shared/auth/use-session';
import { Alert, BrandLogo, Button, Card, FieldWrapper, Input } from '@/shared/ui';
import { loginApi } from './auth.api';

const loginSchema = z.object({
	identifier: z.string().trim().min(1, 'Vui lòng nhập email hoặc tên đăng nhập'),
	password: z.string().min(8, 'Mật khẩu phải có ít nhất 8 ký tự'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

/**
 * 01.04–01.06: Strictly 1-column centered layout across Desktop (1440), Tablet (834), and Mobile (390)
 * per docs/design-system/light-cyan.md.
 */
export default function LoginPage() {
	const [showPassword, setShowPassword] = React.useState(false);
	const [formError, setFormError] = React.useState<string | null>(null);
	const { setSession } = useSession();
	const navigate = useNavigate();
	const location = useLocation();
	const returnTo = (location.state as { from?: string } | null)?.from ?? APP_ROUTES.home;

	const {
		register,
		handleSubmit,
		setError,
		formState: { errors },
	} = useForm<LoginFormValues>({
		resolver: zodResolver(loginSchema),
		defaultValues: { identifier: '', password: '' },
	});

	const mutation = useMutation({
		mutationFn: loginApi,
		onSuccess: (data) => {
			setSession(data.token, data);
			navigate(returnTo, { replace: true });
		},
		onError: (err) => {
			if (isApiError(err)) {
				if (err.fieldErrors?.identifier?.[0]) {
					setError('identifier', { message: err.fieldErrors.identifier[0] });
				}
				if (err.fieldErrors?.password?.[0]) {
					setError('password', { message: err.fieldErrors.password[0] });
				}
				setFormError(err.message);
			} else {
				setFormError('Đăng nhập không thành công. Vui lòng thử lại.');
			}
		},
	});

	const onSubmit = (values: LoginFormValues) => {
		setFormError(null);
		mutation.mutate(values);
	};

	return (
		<div className="flex min-h-dvh flex-col items-center justify-center px-4 py-10">
			<div className="w-full max-w-[440px] space-y-6">
				<div className="flex justify-center">
					<Link to={APP_ROUTES.landing}>
						<BrandLogo />
					</Link>
				</div>

				<Card className="space-y-5 p-6 sm:p-7">
					<div className="space-y-1 text-center">
						<h1 className="type-h1 text-text-default">Đăng nhập</h1>
						<p className="text-sm text-text-subtle">
							Tiếp tục hành trình học tập cùng QuizMate
						</p>
					</div>

					{formError && (
						<Alert tone="danger" title="Không thể đăng nhập">
							{formError}
						</Alert>
					)}

					<form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
						<p className="type-caption text-text-muted">
							Các trường đánh dấu <span className="text-danger-foreground">*</span> là bắt buộc
						</p>
						<FieldWrapper
							id="login-identifier"
							label="Email hoặc tên đăng nhập"
							required
							error={errors.identifier?.message}
						>
							<Input
								id="login-identifier"
								autoComplete="username"
								placeholder="Nhập email hoặc tên đăng nhập"
								error={Boolean(errors.identifier)}
								aria-invalid={Boolean(errors.identifier)}
								aria-describedby={errors.identifier ? 'login-identifier-error' : undefined}
								{...register('identifier')}
							/>
						</FieldWrapper>

						<FieldWrapper
							id="login-password"
							label="Mật khẩu"
							required
							error={errors.password?.message}
						>
							<div className="relative">
								<Input
									id="login-password"
									type={showPassword ? 'text' : 'password'}
									autoComplete="current-password"
									placeholder="Nhập mật khẩu"
									error={Boolean(errors.password)}
									aria-invalid={Boolean(errors.password)}
									aria-describedby={errors.password ? 'login-password-error' : undefined}
									className="pr-11"
									{...register('password')}
								/>
								<button
									type="button"
									onClick={() => setShowPassword((prev) => !prev)}
									aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
									className="absolute right-0 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-sm text-text-muted hover:text-text-default cursor-pointer"
								>
									{showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
								</button>
							</div>
						</FieldWrapper>

						<Button
							type="submit"
							variant="primary"
							size="lg"
							className="w-full"
							isLoading={mutation.isPending}
						>
							Đăng nhập
						</Button>
					</form>

					<p className="text-center text-sm text-text-subtle">
						Chưa có tài khoản?{' '}
						<Link to={APP_ROUTES.register} className="font-semibold text-brand-strong hover:underline">
							Đăng ký ngay
						</Link>
					</p>
				</Card>
			</div>
		</div>
	);
}
