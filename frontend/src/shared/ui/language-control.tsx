import { useState } from 'react';
import { isVietnamese, language, localize, saveLanguage, type Language } from '@/lib/language';
import { notify } from '@/shared/notify/notify';
import { ConfirmDialog } from './confirm-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './select';

const languages: Record<Language, { name: string; flag: string }> = {
	en: { name: 'English', flag: '/flags/gb.svg' },
	vi: { name: 'Tiếng Việt', flag: '/flags/vn.svg' },
};

function languageFlag(src: string) {
	return <img src={src} alt="" width={21} height={14} className="shrink-0 rounded-xs" />;
}

export function LanguageControl() {
	const [open, setOpen] = useState(false);
	const label = localize('Language', 'Ngôn ngữ');
	const current = languages[language];
	return (
		<>
			<Select value={language} onValueChange={(next) => setOpen(next !== language)}>
				<SelectTrigger
					aria-label={label}
					title={current.name}
					className="w-auto min-w-11 shrink-0 gap-1 border-0 bg-transparent px-1 text-sm font-semibold text-inherit enabled:hover:bg-current/10 sm:px-2 md:min-h-11 [&>svg]:text-current"
				>
					<SelectValue>
						<span className="flex items-center gap-2">
							{languageFlag(current.flag)}
							<span aria-hidden="true">{language.toUpperCase()}</span>
							<span className="sr-only" lang={language}>
								{current.name}
							</span>
						</span>
					</SelectValue>
				</SelectTrigger>
				<SelectContent className="min-w-40">
					{Object.entries(languages).map(([code, { name, flag }]) => (
						<SelectItem key={code} value={code}>
							<span className="flex items-center gap-2" lang={code}>
								{languageFlag(flag)}
								{name}
							</span>
						</SelectItem>
					))}
				</SelectContent>
			</Select>
			<ConfirmDialog
				open={open}
				onOpenChange={setOpen}
				title={localize('Switch to Vietnamese?', 'Chuyển sang tiếng Anh?')}
				message={localize(
					'The page will reload. Any unsaved changes will be lost.',
					'Trang sẽ tải lại. Các thay đổi chưa lưu sẽ bị mất.',
				)}
				confirmText={isVietnamese ? 'English' : 'Tiếng Việt'}
				onConfirm={() => {
					try {
						saveLanguage(isVietnamese ? 'en' : 'vi');
					} catch {
						notify.error(
							localize(
								'Allow browser storage to change language.',
								'Hãy cho phép trình duyệt lưu dữ liệu để đổi ngôn ngữ.',
							),
						);
						return;
					}
					window.location.reload();
				}}
			/>
		</>
	);
}
