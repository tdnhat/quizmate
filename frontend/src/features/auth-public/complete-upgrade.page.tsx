import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { CheckCircle2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { APP_ROUTES } from '@/config/routes';
import { isApiError } from '@/shared/api/api-error';
import { Alert, BrandLogo, Button, Card, FieldWrapper, Input } from '@/shared/ui';
import { completeManagedUpgradeApi } from './auth.api';

const upgradeSchema = z
	.object({
		newPassword: z.string().min(8, 'Mật khẩu mới phải có ít nhất 8 ký tự'),
		confirmPassword: z.string().min(8, 'Vui lòng xác nhận mật khẩu mới'),
	})
	.refine((data) => data.newPassword === data.confirmPassword, {
		message: 'Mật khẩu xác nhận không khớp',
		path: ['confirmPassword'],
	});

type UpgradeValues = z.infer<typeof upgradeSchema>;

export default function CompleteUpgradePage() {
	const [searchParams] = useSearchParams();
	const token = searchParams.get('token')?.trim() ?? '';
	const [done, setDone] = React.useState(false);
	const [formError, setFormError] = React.useState<string | null>(null);

	const {
		register,
		handleSubmit,
		formState: { errors },
	} = useForm<UpgradeValues>({
		resolver: zodResolver(upgradeSchema),
		defaultValues: { newPassword: '', confirmPassword: '' },
	});

	const mutation = useMutation({
		mutationFn: completeManagedUpgradeApi,
		onSuccess: () => setDone(true),
		onError: (err) => {
			setFormError(
				isApiError(err)
					? err.message
					: 'Liên kết nâng cấp không hợp lệ hoặc đã hết hạn. Vui lòng nhờ phụ huynh gửi lại.',
			);
		},
	});

	const onSubmit = (values: UpgradeValues) => {
		setFormError(null);
		mutation.mutate({ token, newPassword: values.newPassword });
	};

	return (
		<div className="flex min-h-dvh flex-col items-center justify-center px-4 py-10">
			<div className="w-full max-w-[460px] space-y-6">
				<div className="flex justify-center">
					<Link to={APP_ROUTES.landing}>
						<BrandLogo />
					</Link>
				</div>

				<Card className="space-y-5 p-6 sm:p-7">
					{done ? (
						<div className="flex flex-col items-center space-y-3 py-4 text-center">
							<div className="flex size-12 items-center justify-center rounded-full bg-success-container text-on-success-container">
								<CheckCircle2 className="size-6" aria-hidden="true" />
							</div>
							<h1 className="type-h2 text-text-default">Nâng cấp tài khoản thành công</h1>
							<p className="text-sm text-text-subtle">
								Mật khẩu mới đã được thiết lập. Bạn có thể đăng nhập ngay bằng tài khoản của mình.
							</p>
							<Button asChild variant="primary" size="lg" className="mt-2 w-full">
								<Link to={APP_ROUTES.login}>Đăng nhập ngay</Link>
							</Button>
						</div>
					) : !token ? (
						<div className="space-y-4">
							<h1 className="type-h1 text-text-default text-center">Xác nhận nâng cấp tài khoản</h1>
							<Alert tone="warning" title="Thiếu mã xác nhận">
								Liên kết không chứa mã nâng cấp hợp lệ. Vui lòng mở lại liên kết từ email hoặc nhờ phụ huynh gửi yêu cầu mới.
							</Alert>
							<Button asChild variant="secondary" className="w-full">
								<Link to={APP_ROUTES.login}>Quay về đăng nhập</Link>
							</Button>
						</div>
					) : (
						<>
							<div className="space-y-1 text-center">
								<h1 className="type-h1 text-text-default">Thiết lập mật khẩu riêng</h1>
								<p className="text-sm text-text-subtle">
									Hoàn tất nâng cấp tài khoản con thành tài khoản học sinh độc lập
								</p>
							</div>
							{formError && (
								<Alert tone="danger" title="Không thể hoàn tất nâng cấp">
									{formError}
								</Alert>
							)}
							<form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
								<FieldWrapper
									id="upgrade-password"
									label="Mật khẩu mới"
									required
									error={errors.newPassword?.message}
								>
									<Input
										id="upgrade-password"
										type="password"
										autoComplete="new-password"
										placeholder="Tối thiểu 8 ký tự"
										error={Boolean(errors.newPassword)}
										{...register('newPassword')}
									/>
								</FieldWrapper>
								<FieldWrapper
									id="upgrade-confirm"
									label="Xác nhận mật khẩu mới"
									required
									error={errors.confirmPassword?.message}
								>
									<Input
										id="upgrade-confirm"
										type="password"
										autoComplete="new-password"
										placeholder="Nhập lại mật khẩu mới"
										error={Boolean(errors.confirmPassword)}
										{...register('confirmPassword')}
									/>
								</FieldWrapper>
								<Button type="submit" variant="primary" size="lg" className="w-full" isLoading={mutation.isPending}>
									Xác nhận nâng cấp
								</Button>
							</form>
						</>
					)}
				</Card>
			</div>
		</div>
	);
}
