import { useEffect, useRef, useState } from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/tooltip';
import { AlertCircle, GripVertical, Plus } from '@/shared/icons';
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
	const [dropTarget, setDropTarget] = useState<string>();
	const activeId = items[active]?.id;
	useEffect(() => {
		if (focusMoved.current) {
			current.current?.querySelector<HTMLButtonElement>('[aria-current="step"]')?.focus({ preventScroll: true });
			focusMoved.current = false;
		}
		current.current?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
	}, [active, activeId]);

	return (
		<nav
			aria-label={M.questionsSectionTitle}
			className="min-w-0 border-b border-border-default py-2 lg:sticky lg:top-1 lg:flex lg:max-h-[calc(100dvh-15rem)] lg:flex-col lg:border-b-0 lg:border-e lg:pe-3"
		>
			<h2 className="sr-only text-sm font-semibold text-text-primary lg:not-sr-only lg:px-2 lg:py-1">
				{M.questionsSectionTitle}
			</h2>
			<ol className="flex min-w-0 gap-1 overflow-x-auto p-1 lg:min-h-0 lg:flex-col lg:overflow-x-hidden lg:overflow-y-auto">
				{items.map((item, i) => (
					<li
						key={item.id}
						ref={active === i ? current : undefined}
						onDragOver={(e) => {
							if (disabled || !e.dataTransfer.types.includes('application/x-quizmate-question')) return;
							e.preventDefault();
							setDropTarget(item.id);
						}}
						onDragLeave={(e) => {
							if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDropTarget(undefined);
						}}
						onDrop={(e) => {
							e.preventDefault();
							setDropTarget(undefined);
							const from = items.findIndex(
								(q) =>
									q.id ===
									e.dataTransfer.getData('application/x-quizmate-question'),
							);
							if (!disabled && from >= 0 && from !== i) move(from, i);
						}}
						data-drop={dropTarget === item.id || undefined}
						className="flex shrink-0 items-center rounded-md data-[drop]:bg-brand-subtle data-[drop]:ring-2 data-[drop]:ring-inset data-[drop]:ring-brand-default lg:min-w-0 lg:py-1"
					>
						<span aria-hidden="true" title={M.reorderHint}
							draggable={!disabled && items.length > 1}
							onDragStart={(e) => {
								e.dataTransfer.effectAllowed = 'move';
								e.dataTransfer.setData('application/x-quizmate-question', item.id);
							}}
							onDragEnd={() => setDropTarget(undefined)}
							className="hidden min-h-11 w-8 shrink-0 items-center justify-center text-text-secondary lg:pointer-fine:flex [&[draggable=true]]:cursor-grab active:cursor-grabbing">
							<GripVertical className="pointer-events-none size-4" />
						</span>
						<Button variant="ghost"
							type="button"
							disabled={disabled}
							aria-current={active === i ? 'step' : undefined}
							onClick={() => select(i)}
							aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"
							onKeyDown={(event) => {
								if (!event.altKey || !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
								event.preventDefault();
								const to = i + (event.key === 'ArrowUp' ? -1 : 1);
								if (!disabled && items[to]) {
									focusMoved.current = true;
									move(i, to);
								}
							}}
							className="flex min-h-11 min-w-11 flex-1 items-center gap-1.5 lg:min-w-0 lg:justify-start rounded-md px-2 text-left text-sm hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-focus-ring aria-[current=step]:ring-2 aria-[current=step]:ring-inset aria-[current=step]:ring-brand-default aria-[current=step]:bg-brand-subtle aria-[current=step]:font-semibold aria-[current=step]:text-brand-on-subtle"
						>
							<span className={active === i ? 'font-mono underline underline-offset-4' : 'font-mono'}>
								{i + 1}
							</span>
							<span className="sr-only lg:not-sr-only lg:min-w-0 lg:line-clamp-2 lg:whitespace-normal lg:wrap-anywhere">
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
					</li>
				))}
			</ol>
			<div className="mt-1 flex shrink-0 flex-wrap items-center justify-between gap-1">
				<Button type="button" variant="outline" disabled={disabled} onClick={add}
					className="min-h-11 flex-1 gap-1 px-2">
					<Plus className="size-4" aria-hidden="true" />
					{M.addQuestionButton}
				</Button>
			</div>
			{items[active] && (
				<span role="status" className="sr-only">{M.position(active + 1, items.length)}</span>
			)}
		</nav>
	);
}
