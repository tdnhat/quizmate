import * as React from 'react';
import { Tooltip as AstryxTooltip } from '@astryxdesign/core/Tooltip';

type LayerPlacement = 'above' | 'below' | 'start' | 'end';
type LayerAlignment = 'start' | 'center' | 'end';

const SIDE_TO_PLACEMENT: Record<'top' | 'right' | 'bottom' | 'left', LayerPlacement> = {
	top: 'above',
	bottom: 'below',
	left: 'start',
	right: 'end',
};

function TooltipProvider({ children }: { delayDuration?: number; children: React.ReactNode }) {
	return <>{children}</>;
}

interface TooltipTriggerProps {
	asChild?: boolean;
	children?: React.ReactNode;
}

const TooltipTrigger: React.FC<TooltipTriggerProps> = ({ children }) => <>{children}</>;
TooltipTrigger.displayName = 'TooltipTrigger';

interface TooltipContentProps {
	side?: 'top' | 'right' | 'bottom' | 'left';
	align?: LayerAlignment;
	sideOffset?: number;
	hidden?: boolean;
	className?: string;
	children?: React.ReactNode;
}

const TooltipContent: React.FC<TooltipContentProps> = () => null;
TooltipContent.displayName = 'TooltipContent';

function Tooltip({ children }: { children?: React.ReactNode }) {
	let trigger: React.ReactNode = null;
	let contentProps: TooltipContentProps | null = null;

	React.Children.forEach(children, (child) => {
		if (!React.isValidElement(child)) return;
		if (child.type === TooltipTrigger) {
			trigger = (child.props as TooltipTriggerProps).children;
		} else if (child.type === TooltipContent) {
			contentProps = child.props as TooltipContentProps;
		}
	});

	if (!contentProps || (contentProps as TooltipContentProps).hidden || !(contentProps as TooltipContentProps).children) {
		return <>{trigger}</>;
	}

	const resolved = contentProps as TooltipContentProps;
	const placement = resolved.side ? SIDE_TO_PLACEMENT[resolved.side] : 'above';

	return (
		<AstryxTooltip
			content={resolved.children}
			placement={placement}
			alignment={resolved.align ?? 'center'}
		>
			{trigger}
		</AstryxTooltip>
	);
}

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider };
