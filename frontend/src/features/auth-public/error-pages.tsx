import { FileQuestion, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { BrandLogo, Button, Card } from '@/shared/ui';

export function ForbiddenPage() {
	return (
		<div className="flex min-h-dvh flex-col items-center justify-center px-4 py-10">
			<div className="w-full max-w-[460px] space-y-6 text-center">
				<div className="flex justify-center">
					<BrandLogo />
				</div>
				<Card className="flex flex-col items-center gap-3 p-8">
					<div className="flex size-14 items-center justify-center rounded-full bg-danger-container text-on-danger-container">
						<ShieldAlert className="size-7" aria-hidden="true" />
					</div>
					<span className="type-numeric text-3xl font-extrabold text-brand-strong">403</span>
					<h1 className="type-h2 text-text-default">Không có quyền truy cập</h1>
					<p className="text-sm text-text-subtle">
						Tài khoản hoặc vai trò hiện tại của bạn chưa được cấp quyền mở trang này.
					</p>
					<div className="mt-2 flex flex-wrap justify-center gap-2">
						<Button asChild variant="secondary">
							<Link to={APP_ROUTES.login}>Đổi tài khoản</Link>
						</Button>
						<Button asChild variant="primary">
							<Link to={APP_ROUTES.home}>Quay về trang chủ</Link>
						</Button>
					</div>
				</Card>
			</div>
		</div>
	);
}

export function NotFoundPage() {
	return (
		<div className="flex min-h-dvh flex-col items-center justify-center px-4 py-10">
			<div className="w-full max-w-[460px] space-y-6 text-center">
				<div className="flex justify-center">
					<BrandLogo />
				</div>
				<Card className="flex flex-col items-center gap-3 p-8">
					<div className="flex size-14 items-center justify-center rounded-full bg-brand-subtle text-brand-strong">
						<FileQuestion className="size-7" aria-hidden="true" />
					</div>
					<span className="type-numeric text-3xl font-extrabold text-brand-strong">404</span>
					<h1 className="type-h2 text-text-default">Không tìm thấy trang</h1>
					<p className="text-sm text-text-subtle">
						Đường dẫn có thể đã thay đổi hoặc nội dung bạn tìm không còn tồn tại.
					</p>
					<Button asChild variant="primary" className="mt-2">
						<Link to={APP_ROUTES.landing}>Quay về trang chủ</Link>
					</Button>
				</Card>
			</div>
		</div>
	);
}
