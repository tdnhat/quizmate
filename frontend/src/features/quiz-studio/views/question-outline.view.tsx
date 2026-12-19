import { useEffect, useRef } from 'react';
import { UI_MESSAGES } from '@/shared/ui/ui-messages.const';
import { IconButton } from '@/shared/ui/icon-button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/tooltip';
import { AlertCircle, ArrowUp, ArrowDown, Plus } from '@/shared/icons';
import { Button } from '@/shared/ui/button';
import { QUIZ_STUDIO_MESSAGES as M } from '../configurations/messages.const';

interface Props {
	items: { id: string; text: string; issues?: number }[];
	active: number;
	disabled: boolean;
	add: () => void;
	select: (index: number) => void;
	move: (from: number, to: number) => void;
}

export function QuestionOutline({ items, active, disabled, add, select, move }: Props) {
	const current = useRef<HTMLLIElement>(null);
	const focusMoved = useRef(false);
	const activeId = items[active]?.id;
	useEffect(() => {
		if (focusMoved.current) {
			current.current?.querySelector<HTMLButtonElement>('[aria-current="step"]')?.focus({ preventScroll: true });
			focusMoved.current = false;
		}
		current.current?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
	}, [active, activeId]);

	const controls = (index: number) => (
		<div className="flex shrink-0">
			{[-1, 1].map((delta) => (
				<IconButton
					key={delta}
					type="button"
					className="size-11 md:size-11"
					label={delta < 0 ? M.moveUp(index + 1) : M.moveDown(index + 1)}
					disabled={disabled || !items[index + delta]}
					disabledReason={disabled ? undefined : delta < 0 ? UI_MESSAGES.firstItem : UI_MESSAGES.lastItem}
					onClick={() => {
						focusMoved.current = true;
						move(index, index + delta);
					}}
				>
					{delta < 0 ? <ArrowUp aria-hidden="true" /> : <ArrowDown aria-hidden="true" />}
				</IconButton>
			))}
		</div>
	);
	return (
		<nav
			aria-label={M.questionsSectionTitle}
			className="min-w-0 rounded-lg border border-border-default bg-surface p-2 lg:sticky lg:top-1 lg:flex lg:max-h-[calc(100dvh-11rem)] lg:flex-col"
		>
			<h2 className="sr-only text-sm font-semibold text-text-primary lg:not-sr-only lg:px-2 lg:py-1">
				{M.questionsSectionTitle}
			</h2>
			<ol className="flex min-w-0 gap-1 overflow-x-auto p-1 lg:min-h-0 lg:flex-col lg:overflow-x-hidden lg:overflow-y-auto">
				{items.map((item, i) => (
					<li
						key={item.id}
						ref={active === i ? current : undefined}
						draggable={!disabled}
						onDragStart={(e) =>
							e.dataTransfer.setData('application/x-quizmate-question', item.id)
						}
						onDragOver={(e) => e.preventDefault()}
						onDrop={(e) => {
							e.preventDefault();
							const from = items.findIndex(
								(q) =>
									q.id ===
									e.dataTransfer.getData('application/x-quizmate-question'),
							);
							if (!disabled && from >= 0 && from !== i) move(from, i);
						}}
						className="flex shrink-0 items-center rounded-md lg:min-w-0"
					>
						<Button variant="ghost"
							type="button"
							disabled={disabled}
							aria-current={active === i ? 'step' : undefined}
							onClick={() => select(i)}
							className="flex min-h-11 min-w-11 flex-1 items-center gap-1.5 lg:min-w-0 lg:justify-start rounded-md px-2 text-left text-sm hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-focus-ring aria-[current=step]:ring-2 aria-[current=step]:ring-inset aria-[current=step]:ring-brand-default aria-[current=step]:bg-brand-subtle aria-[current=step]:font-semibold aria-[current=step]:text-brand-on-subtle"
						>
							<span className={active === i ? 'font-mono underline underline-offset-4' : 'font-mono'}>
								{i + 1}
							</span>
							<span className="sr-only lg:not-sr-only lg:min-w-0 lg:truncate">
								{item.text.trim() || M.untitled}
							</span>
							{item.issues ? (
								<Tooltip delay={300}>
									<TooltipTrigger>
										<span className="shrink-0" role="img" aria-label={M.issues(item.issues)}>
											<AlertCircle aria-hidden="true" />
										</span>
									</TooltipTrigger>
									<TooltipContent>{M.issues(item.issues)}</TooltipContent>
								</Tooltip>
							) : null}
						</Button>
						<div className="hidden lg:block">{controls(i)}</div>
					</li>
				))}
			</ol>
			<div className="mt-1 flex shrink-0 flex-wrap items-center justify-between gap-1">
				<Button type="button" variant="outline" disabled={disabled} onClick={add}
					className="min-h-11 flex-1 gap-1 px-2">
					<Plus className="size-4" aria-hidden="true" />
					{M.addQuestionButton}
				</Button>
				{items[active] && <div className="lg:hidden">{controls(active)}</div>}
			</div>
			{items[active] && (
				<span role="status" className="sr-only">{M.position(active + 1, items.length)}</span>
			)}
		</nav>
	);
}
