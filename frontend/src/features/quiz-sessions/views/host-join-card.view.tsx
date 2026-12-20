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
		<Card className="min-w-0 border-border-default bg-surface bg-notebook-grid">
			<CardHeader className="text-center">
				<CardTitle className="flex items-center justify-center gap-2 text-base text-text-primary">
					<QrCode className="h-4 w-4 text-brand" aria-hidden="true" />
					{M.scanToJoin}
				</CardTitle>
			</CardHeader>
			<CardContent className="flex flex-col items-center gap-4">
				<div className="max-w-full rounded-lg border border-border-subtle bg-qr-paper p-3">
					<QRCodeSVG
						value={joinUrl}
						size={180}
						marginSize={4}
						aria-hidden="true"
						className="h-auto max-w-full"
					/>
				</div>
				<div className="@container w-full text-center">
					<div className="text-xs text-text-muted">{M.joinCodeLabel}</div>
					<div
						role="img"
						aria-label={joinCode.split('').join(' ')}
						className="font-mono text-[clamp(1.5rem,26cqi,6rem)] leading-tight font-bold tracking-tight text-brand-default"
					>
						{joinCode}
					</div>
					<div className="mt-2 text-xs text-text-muted">{M.joinLinkLabel}</div>
					<div className="break-all text-sm font-medium text-text-primary">
						{joinUrlLabel}
					</div>
				</div>
				<span className="sr-only" role="status">
					{copiedMessage}
				</span>
				<div className="flex flex-wrap justify-center gap-2">
					<Button
						type="button"
						variant="outline"
						size="sm"
						className="min-h-11"
						onClick={onCopyCode}
					>
						<Copy className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
						{copiedMessage === M.codeCopiedToast ? copiedMessage : M.copyCodeButton}
					</Button>
					<Button
						type="button"
						variant="outline"
						size="sm"
						className="min-h-11"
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
