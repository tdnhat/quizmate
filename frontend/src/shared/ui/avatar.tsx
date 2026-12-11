import * as React from 'react';
import { Avatar as AstryxAvatar } from '@astryxdesign/core/Avatar';
import { cn } from '@/lib/cn';

interface AvatarImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
	src?: string;
	alt?: string;
}

interface AvatarFallbackProps extends React.HTMLAttributes<HTMLSpanElement> {
	children?: React.ReactNode;
}

const AvatarImage: React.FC<AvatarImageProps> = () => null;
AvatarImage.displayName = 'AvatarImage';

const AvatarFallback: React.FC<AvatarFallbackProps> = () => null;
AvatarFallback.displayName = 'AvatarFallback';

function Avatar({
	className,
	children,
	...props
}: React.HTMLAttributes<HTMLDivElement>) {
	let src: string | undefined;
	let alt: string | undefined;
	let fallbackName: string | undefined;

	React.Children.forEach(children, (child) => {
		if (!React.isValidElement(child)) return;
		if (child.type === AvatarImage) {
			const imgProps = child.props as AvatarImageProps;
			src = imgProps.src;
			alt = imgProps.alt;
		} else if (child.type === AvatarFallback) {
			const fbProps = child.props as AvatarFallbackProps;
			if (typeof fbProps.children === 'string') {
				fallbackName = fbProps.children;
			}
		}
	});

	return (
		<AstryxAvatar
			data-slot="avatar"
			src={src}
			alt={alt}
			name={alt ?? fallbackName}
			tooltip={false}
			className={cn('shrink-0', className)}
			{...props}
		/>
	);
}

export { Avatar, AvatarImage, AvatarFallback };
