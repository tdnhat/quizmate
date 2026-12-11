import * as React from 'react';
import { Banner, type BannerStatus } from '@astryxdesign/core/Banner';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/cn';

const alertVariants = cva(
	'relative w-full rounded-lg border p-4 [&>svg~*]:pl-7 [&>svg]:absolute [&>svg]:left-4 [&>svg]:top-4',
	{
		variants: {
			variant: {
				default: 'bg-background text-foreground',
				destructive:
					'border-destructive/50 text-destructive dark:border-destructive [&>svg]:text-destructive',
			},
		},
		defaultVariants: {
			variant: 'default',
		},
	},
);

const AlertTitle = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLHeadingElement>>(
	({ className, ...props }, ref) => (
		<h5
			ref={ref}
			className={cn('mb-1 font-medium leading-none tracking-tight', className)}
			{...props}
		/>
	),
);
AlertTitle.displayName = 'AlertTitle';

const AlertDescription = React.forwardRef<
	HTMLParagraphElement,
	React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
	<div ref={ref} className={cn('text-sm [&_p]:leading-relaxed', className)} {...props} />
));
AlertDescription.displayName = 'AlertDescription';

const STATUS_MAP: Record<NonNullable<VariantProps<typeof alertVariants>['variant']>, BannerStatus> =
	{
		default: 'info',
		destructive: 'error',
	};

const Alert = React.forwardRef<
	HTMLDivElement,
	React.HTMLAttributes<HTMLDivElement> & VariantProps<typeof alertVariants>
>(({ className, variant = 'default', children, ...props }, ref) => {
	let title: React.ReactNode = null;
	let description: React.ReactNode = null;

	React.Children.forEach(children, (child) => {
		if (!React.isValidElement<{ children?: React.ReactNode }>(child)) return;
		if (child.type === AlertTitle) {
			title = child.props.children;
		} else if (child.type === AlertDescription) {
			description = child.props.children;
		}
	});

	if (title !== null || description !== null) {
		const status = variant ? STATUS_MAP[variant] : 'info';
		return (
			<Banner
				ref={ref}
				role="alert"
				status={status}
				title={title ?? description}
				description={title !== null ? description : undefined}
				collapsible={false}
				className={className}
				{...props}
			/>
		);
	}

	return (
		<div
			ref={ref}
			role="alert"
			className={cn(alertVariants({ variant }), className)}
			{...props}
		>
			{children}
		</div>
	);
});
Alert.displayName = 'Alert';

export { Alert, AlertTitle, AlertDescription };
