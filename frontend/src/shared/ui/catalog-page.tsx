import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { localize as t } from '@/lib/language';
import { LanguageControl } from './language-control';
export function CatalogPage({
	title,
	back,
	backLabel,
	children,
	actions,
}: {
	title: string;
	back: string;
	backLabel?: string;
	children: ReactNode;
	actions?: ReactNode;
}) {
	const label = backLabel ?? t('Home', 'Trang chủ');
	return (
		<div className="min-w-0 wrap-anywhere">
			<header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b bg-surface-default px-4 md:h-16 md:px-6 lg:px-8">
				<Link
					aria-label={label}
					className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold hover:text-brand-default"
					to={back}
				>
					<ArrowLeft size={18} />
					<span className="hidden lg:inline">{label}</span>
				</Link>
				<h1 className="mr-auto min-w-0 truncate type-h3">{title}</h1>
				{actions}
				<div className="hidden lg:block">
					<LanguageControl />
				</div>
			</header>
			<div className="mx-auto w-full max-w-[74rem] space-y-5 px-4 py-5 md:px-6 md:py-8">
				{children}
			</div>
		</div>
	);
}
