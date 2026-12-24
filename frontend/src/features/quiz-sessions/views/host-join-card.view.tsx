import { QRCodeSVG } from 'qrcode.react';
import { Copy, QrCode } from '@/shared/icons';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { QUIZ_SESSIONS_MESSAGES } from '../configurations/messages.const';

const M = QUIZ_SESSIONS_MESSAGES.host;

export interface HostJoinCardViewProps {
	joinCode: string;
	joinUrl: string;
	/** The last copy confirmation, announced and shown on its button. */
	copiedMessage: string;
	onCopyCode: () => void;
	onCopyLink: () => void;
}

/** How players join: QR code, join code and link, readable on a projector. */
export function HostJoinCardView({
	joinCode,
	joinUrl,
	copiedMessage,
	onCopyCode,
	onCopyLink,
}: HostJoinCardViewProps) {
	// Shown without the scheme so it reads well on a projector.
	const joinUrlLabel = joinUrl.replace(/^https?:\/\//, '');

	return (
		<Card className="min-w-0 rounded-(--radius-hero) border-brand-border bg-brand-subtle">
			<CardHeader className="sr-only">
				<CardTitle className="flex items-center justify-center gap-2 text-base text-text-primary">
					<QrCode className="h-4 w-4 text-brand" aria-hidden="true" />
					{M.scanToJoin}
				</CardTitle>
			</CardHeader>
			<CardContent className="@container grid justify-items-center gap-3">
				<div className="max-w-full self-center rounded-control border border-border-subtle bg-white p-2 @2xl:row-span-2 @2xl:col-start-2">
					<QRCodeSVG
						value={joinUrl}
						size={144}
						marginSize={4}
						aria-hidden="true"
						className="h-auto max-w-full max-sm:w-32"
					/>
				</div>
				<div className="@container order-first w-full min-w-0 text-center @2xl:col-start-1 @2xl:row-start-1">
					<div className="text-sm font-semibold text-brand-strong">{M.joinCodeLabel}</div>
					<div
						role="img"
						aria-label={joinCode.split('').join(' ')}
						className="font-mono text-[clamp(1.5rem,17cqi,3rem)] leading-tight font-bold tracking-widest text-brand-strong"
					>
						{joinCode.replace(/^(.{3})(.{3})$/, '$1 $2')}
					</div>
					<div className="sr-only">{M.joinLinkLabel}</div>
					<div className="mt-2 break-all text-sm text-text-secondary max-lg:sr-only">
						{joinUrlLabel}
					</div>
				</div>
				<span className="sr-only" role="status">
					{copiedMessage}
				</span>
				<div className="flex flex-wrap justify-center gap-2 @2xl:col-start-1">
					<Button
						type="button"
						variant="outline"
						size="sm"
						className="min-h-11 max-sm:px-2 max-sm:text-xs"
						onClick={onCopyCode}
					>
						<Copy className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
						{copiedMessage === M.codeCopiedToast ? copiedMessage : M.copyCodeButton}
					</Button>
					<Button
						type="button"
						variant="outline"
						size="sm"
						className="min-h-11 max-sm:px-2 max-sm:text-xs"
						onClick={onCopyLink}
					>
						<Copy className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
						{copiedMessage === M.linkCopiedToast ? copiedMessage : M.copyLinkButton}
					</Button>
				</div>
			</CardContent>
		</Card>
	);
}
