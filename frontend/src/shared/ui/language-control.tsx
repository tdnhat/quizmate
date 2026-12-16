import { useState } from 'react';
import { isVietnamese, language, localize, saveLanguage, type Language } from '@/lib/language';
import { notify } from '@/shared/notify/notify';
import { ConfirmDialog } from './confirm-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './select';

const languages: Record<Language, string> = { en: 'English', vi: 'Tiếng Việt' };

export function LanguageControl() {
	const [open, setOpen] = useState(false);
	const label = localize('Language', 'Ngôn ngữ');
	const current = languages[language];
	return (
		<>
			<Select value={language} onValueChange={(next) => setOpen(next !== language)}>
				<SelectTrigger
					aria-label={label}
					title={current}
					className="w-auto min-w-11 shrink-0 gap-1 border-0 bg-transparent px-1 text-sm font-semibold text-inherit enabled:hover:bg-current/10 sm:px-2 md:min-h-11 [&>svg]:text-current"
				>
					<SelectValue>
						<span className="flex items-center gap-2">

							<span aria-hidden="true">{language.toUpperCase()}</span>
							<span className="sr-only" lang={language}>
								{current}
							</span>
						</span>
					</SelectValue>
				</SelectTrigger>
				<SelectContent className="min-w-40">
					{Object.entries(languages).map(([code, name]) => (
						<SelectItem key={code} value={code}>
							<span className="flex items-center gap-2" lang={code}>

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
