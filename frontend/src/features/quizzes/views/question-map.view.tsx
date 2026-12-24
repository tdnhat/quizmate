import { cn } from '@/lib/cn';
import { useIsMobile } from '@/shared/hooks/use-media-query';
import { Check, Flag } from '@/shared/icons';
import { Button } from '@/shared/ui/button';
import { Checkbox } from '@/shared/ui/checkbox';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/shared/ui/sheet';
import { TAKE_QUIZ_MESSAGES as M } from '../configurations/messages.const';

interface MapProps {
	items: { id: number; answered: boolean; flagged: boolean }[];
	current: number;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onJump: (index: number) => void;
	onSubmit: () => void;
	shortcuts: boolean;
	onShortcutsChange: (enabled: boolean) => void;
	disabled: boolean;
}

export function QuestionMapView({
	items,
	current,
	open,
	onOpenChange,
	onJump,
	onSubmit,
	shortcuts,
	onShortcutsChange,
	disabled,
}: MapProps) {
	const isMobile = useIsMobile();
	const answered = items.filter((item) => item.answered).length;
	const summary = M.answeredCount(answered, items.length);
	const percent = Math.round((answered / Math.max(items.length, 1)) * 100);
	return (
		<Sheet open={open} onOpenChange={onOpenChange}>
			<SheetTrigger className="flex min-h-11 w-full min-w-0 flex-col justify-center gap-2 rounded-control focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring">
				<span className="sr-only">{M.mapLabel}</span>
				<span className="flex w-full justify-center sm:justify-between gap-x-2 text-xs font-medium text-text-secondary sm:text-sm">
					<span>{M.questionProgress(current + 1, items.length)}</span>
					<span className="max-sm:sr-only" aria-live="polite" aria-atomic="true">
						{summary} · {percent}%
					</span>
				</span>
				<span
					aria-hidden="true"
					className="h-2 w-full overflow-hidden rounded-full bg-surface-muted"
				>
					<span
						className="block h-full rounded-full bg-brand-strong motion-safe:transition-[width]"
						style={{ width: percent + '%' }}
					/>
				</span>
			</SheetTrigger>
			<SheetContent
				side={isMobile ? 'bottom' : 'right'}
				className={cn(
					'w-full gap-4 bg-surface p-5',
					isMobile ? 'max-h-[85dvh] rounded-t-container' : 'sm:max-w-md',
				)}
			>
				<SheetTitle className="pr-12 text-xl">{M.navigatorTitle}</SheetTitle>
				<div className="flex flex-wrap justify-between gap-2 text-sm text-text-secondary">
					<span>{summary}</span>
					<span>{M.flaggedCount(items.filter((item) => item.flagged).length)}</span>
				</div>
				<div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1">
					<div className="grid grid-cols-[repeat(auto-fill,minmax(3rem,1fr))] gap-2">
						{items.map((item, i) => (
							<Button
								key={item.id}
								variant="outline"
								aria-current={i === current ? 'step' : undefined}
								aria-label={M.navigatorQuestionLabel(
									i + 1,
									item.answered,
									item.flagged,
								)}
								onClick={() => onJump(i)}
								className={cn(
									'relative min-h-12 px-1 tabular-nums',
									item.answered &&
										'border-brand-default bg-brand-subtle text-brand-on-subtle',
									i === current &&
										'ring-2 ring-brand-default ring-offset-2 ring-offset-surface',
								)}
							>
								{i + 1}
								{item.answered && <Check className="size-3" aria-hidden="true" />}
								{item.flagged && (
									<Flag
										className="absolute top-0.5 right-0.5 size-3 fill-current text-warning"
										aria-hidden="true"
									/>
								)}
							</Button>
						))}
					</div>
				</div>
				<div className="border-t border-border-subtle pb-[env(safe-area-inset-bottom)]">
					<label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
						<Checkbox checked={shortcuts} onCheckedChange={onShortcutsChange} />
						{M.shortcuts}
					</label>
					{shortcuts && <p className="mb-4 text-sm text-text-secondary">{M.keyHint}</p>}
					<Button className="min-h-11 w-full" disabled={disabled} onClick={onSubmit}>
						{M.submitButton}
					</Button>
				</div>
			</SheetContent>
		</Sheet>
	);
}
