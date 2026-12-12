import { LANDING_MESSAGES } from '../configurations/messages.const';

export function LiveSessionPreview() {
	return (
		<div
			role="img"
			aria-label={LANDING_MESSAGES.previewAriaLabel}
			className="overflow-hidden rounded-xl border border-border-default bg-surface p-4 text-left shadow-lg sm:p-6"
		>
			<div aria-hidden="true" className="space-y-4">
				<div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
					<span className="text-sm font-semibold text-text-primary">
						{LANDING_MESSAGES.previewHeaderTitle}
					</span>
					<div className="inline-flex items-center gap-2 rounded-md border border-brand-border bg-brand-subtle px-2.5 py-1 text-xs">
						<span className="text-text-secondary">
							{LANDING_MESSAGES.previewJoinCodeLabel}:
						</span>
						<span className="font-mono font-semibold tracking-wider text-brand">
							{LANDING_MESSAGES.previewJoinCodeValue}
						</span>
					</div>
				</div>

				<div className="grid grid-cols-1 gap-4 md:grid-cols-3">
					<div className="space-y-4 rounded-lg border border-border-default bg-surface-subtle p-4 md:col-span-2">
						<div className="space-y-2">
							<span className="text-xs font-medium text-text-muted">
								{LANDING_MESSAGES.previewQuestionCounter}
							</span>
							<div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
								<div className="h-full w-2/5 rounded-full bg-brand" />
							</div>
						</div>

						<p className="text-base font-semibold text-text-primary sm:text-lg">
							{LANDING_MESSAGES.previewQuestionText}
						</p>

						<div className="grid grid-cols-2 gap-2.5">
							{LANDING_MESSAGES.previewOptions.map((option, index) => (
								<div
									key={option}
									className={
										index === 0
											? 'rounded-lg border border-brand-border bg-brand-subtle px-3 py-2.5 text-sm font-medium text-brand'
											: 'rounded-lg border border-border-default bg-surface px-3 py-2.5 text-sm font-medium text-text-primary'
									}
								>
									{option}
								</div>
							))}
						</div>
					</div>

					<div className="space-y-3 rounded-lg border border-border-default bg-surface-subtle p-4">
						<span className="block text-xs font-semibold text-text-muted">
							{LANDING_MESSAGES.previewParticipantsTitle}
						</span>
						<div className="space-y-2">
							{LANDING_MESSAGES.previewParticipants.map((participant) => (
								<div
									key={participant.name}
									className="flex items-center justify-between gap-2 rounded-md bg-surface px-2.5 py-1.5"
								>
									<div className="flex min-w-0 items-center gap-2">
										<span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-subtle text-xs font-semibold text-brand">
											{participant.initial}
										</span>
										<span className="truncate text-xs font-medium text-text-primary">
											{participant.name}
										</span>
									</div>
									<span className="shrink-0 text-xs font-medium text-text-secondary">
										{participant.points}
									</span>
								</div>
							))}
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}

export default LiveSessionPreview;
