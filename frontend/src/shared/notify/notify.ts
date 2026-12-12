import { createElement } from 'react';
import toast from 'react-hot-toast';
import { AlertTriangle } from '@/shared/icons';
import { getApiErrorMessage } from '@/shared/api/api-error';

export const notify = {
	success(message: string) {
		toast.success(message, { id: `success:${message}` });
	},
	error(error: unknown) {
		const message = typeof error === 'string' ? error : getApiErrorMessage(error);
		toast.error(message, { id: `error:${message}` });
	},
	info(message: string) {
		toast(message, { id: `info:${message}` });
	},
	warning(message: string) {
		toast(message, {
			id: `warning:${message}`,
			icon: createElement(AlertTriangle, {
				className: 'h-5 w-5 shrink-0 text-warning',
				'aria-hidden': true,
			}),
		});
	},
};
