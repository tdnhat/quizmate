import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from '@/shared/icons';
import { UI_MESSAGES } from './ui-messages.const';
import { IconButton } from './icon-button';
import { Sheet, SheetContent, SheetTitle } from './sheet';

type Props = {
	title: string;
	fullPage: string;
	onClose: () => void;
	onPrevious?: () => void;
	onNext?: () => void;
	children: ReactNode;
};

export function DetailDrawer({ title, fullPage, onClose, onPrevious, onNext, children }: Props) {
	return (
		<Sheet open onOpenChange={(open) => { if (!open) onClose(); }}>
			<SheetContent className="w-full gap-0 sm:max-w-[560px]">
				<div className="flex flex-wrap items-center gap-1 border-b py-2 pl-4 pr-14">
					<SheetTitle className="mr-auto min-w-0 wrap-anywhere">{title}</SheetTitle>
					<IconButton label={UI_MESSAGES.drawer.previous} disabledReason={UI_MESSAGES.firstItem} disabled={!onPrevious} onClick={onPrevious}>
						<ChevronLeft aria-hidden="true" />
					</IconButton>
					<IconButton label={UI_MESSAGES.drawer.next} disabledReason={UI_MESSAGES.lastItem} disabled={!onNext} onClick={onNext}>
						<ChevronRight aria-hidden="true" />
					</IconButton>
					<Link className="px-2 py-3 text-sm text-brand underline" to={fullPage} replace>
						{UI_MESSAGES.drawer.openFullPage}
					</Link>
				</div>
				<div key={fullPage} className="min-h-0 flex-1 overflow-y-auto p-4">{children}</div>
			</SheetContent>
		</Sheet>
	);
}
