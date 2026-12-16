import { isVietnamese, localize } from '@/lib/language';
export const ZOD_MESSAGES = {
	required: localize('This field is required.', 'Vui lòng điền thông tin này.'),
	invalidEmail: localize('Enter a valid email address.', 'Nhập địa chỉ email hợp lệ.'),
	tooShort: (min: number) =>
		isVietnamese ? `Cần ít nhất ${min} ký tự.` : `Must be at least ${min} characters.`,
	tooLong: (max: number) =>
		isVietnamese ? `Tối đa ${max} ký tự.` : `Must be at most ${max} characters.`,
	minNumber: (min: number) =>
		isVietnamese ? `Tối thiểu là ${min}.` : `Must be at least ${min}.`,
	maxNumber: (max: number) => (isVietnamese ? `Tối đa là ${max}.` : `Must be at most ${max}.`),
} as const;
