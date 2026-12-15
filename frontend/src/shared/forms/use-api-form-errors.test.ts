import { expect, it, vi } from 'vitest';
import { ApiError } from '@/shared/api/api-error';
import { applyApiFormErrors } from './use-api-form-errors';

it('focuses the first known field in form order, independently of server order', () => {
	const setError = vi.fn();
	const error = new ApiError({
		status: 400, title: 'Invalid form', message: 'Invalid form',
		fieldErrors: { Password: ['Invalid password'], Email: ['Invalid email'] },
	});
	expect(applyApiFormErrors(error, { setError, knownFields: ['email', 'password'] })).toBe(true);
	expect(setError).toHaveBeenNthCalledWith(1, 'email',
		{ type: 'server', message: 'Invalid email' }, { shouldFocus: true });
	expect(setError).toHaveBeenNthCalledWith(2, 'password',
		{ type: 'server', message: 'Invalid password' }, { shouldFocus: false });
});

it('leaves unmatched errors to the caller', () => {
	const setError = vi.fn();
	const error = new ApiError({
		status: 400, title: 'Invalid form', message: 'Invalid form',
		fieldErrors: { Other: ['Invalid input'] },
	});
	expect(applyApiFormErrors(error, { setError, knownFields: ['email'] })).toBe(false);
	expect(setError).not.toHaveBeenCalled();
});
