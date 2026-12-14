import { UI_MESSAGES } from '@/shared/ui/ui-messages.const';
import { IconButton } from '@/shared/ui/icon-button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/tooltip';
import { AlertCircle, ArrowUp, ArrowDown } from '@/shared/icons';
import { Button } from '@/shared/ui/button';
import { SelectField, SelectOption } from '@/shared/ui/select-field';
import { QUIZ_STUDIO_MESSAGES as M } from '../configurations/messages.const';

interface Props {
	items: { id: string; text: string; issues?: number }[];
	active: number;
	disabled: boolean;
	select: (index: number) => void;
	move: (from: number, to: number) => void;
}

export function QuestionOutline({ items, active, disabled, select, move }: Props) {
	const controls = (index: number) => (
		<div className="flex shrink-0">
			{[-1, 1].map((delta) => (
				<IconButton
					key={delta}
					type="button"
					className="size-11 md:size-8"
					label={delta < 0 ? M.moveUp(index + 1) : M.moveDown(index + 1)}
					disabled={disabled || !items[index + delta]}
					disabledReason={disabled ? undefined : delta < 0 ? UI_MESSAGES.firstItem : UI_MESSAGES.lastItem}
					onClick={() => move(index, index + delta)}
				>
					{delta < 0 ? <ArrowUp aria-hidden="true" /> : <ArrowDown aria-hidden="true" />}
				</IconButton>
			))}
		</div>
	);
	return (
		<nav
			aria-label={M.questionsSectionTitle}
			className="min-w-0 rounded-lg border border-border-default bg-surface p-2 md:sticky md:top-1 md:max-h-[calc(100dvh-11rem)] md:overflow-y-auto"
		>
			<div className="flex min-w-0 items-center gap-1 md:hidden">
				<SelectField
					className="min-h-11 min-w-0 flex-1"
					value={active}
					aria-label={M.questionsSectionTitle}
					onChange={(v) => select(Number(v))}
				>
					{items.map((item, i) => (
						<SelectOption key={item.id} value={i}>
							{M.position(i + 1, items.length)}{item.issues ? ' · ' + M.issues(item.issues) : ''}
						</SelectOption>
					))}
				</SelectField>
				{controls(active)}
			</div>
			<ol className="hidden space-y-1 md:block">
				{items.map((item, i) => (
					<li
						key={item.id}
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
						className="flex items-center rounded-md"
					>
						<Button variant="ghost"
							type="button"
							aria-current={active === i ? 'step' : undefined}
							onClick={() => select(i)}
							className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-md px-2 text-left text-sm hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-focus-ring aria-[current=step]:bg-brand-subtle aria-[current=step]:font-semibold aria-[current=step]:text-brand-on-subtle"
						>
							<span className="font-mono">{i + 1}</span>
							<span className="min-w-0 truncate py-[.1em]">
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
						{controls(i)}
					</li>
				))}
			</ol>
		</nav>
	);
}
