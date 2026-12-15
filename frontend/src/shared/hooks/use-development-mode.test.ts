import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useDevelopmentMode } from './use-development-mode';

describe('Developer mode', () => {
	afterEach(() => {
		vi.unstubAllEnvs();
		localStorage.removeItem('quizmate.development-mode.41');
		localStorage.removeItem('quizmate.development-mode.42');
	});

	it('updates subscribers immediately and remembers the choice for this account', () => {
		vi.stubEnv('VITE_ARCADE_PRACTICE', 'false');
		const settings = renderHook(() => useDevelopmentMode(41));
		const menu = renderHook((id: number) => useDevelopmentMode(id), { initialProps: 41 });
		expect(menu.result.current[0]).toBe(false);
		act(() => settings.result.current[1](true));
		expect(menu.result.current[0]).toBe(true);
		menu.rerender(42);
		expect(menu.result.current[0]).toBe(false);
		menu.rerender(41);
		expect(menu.result.current[0]).toBe(true);
	});

	it('lets students opt out even when the build enables Arcade by default', () => {
		vi.stubEnv('VITE_ARCADE_PRACTICE', 'true');
		const settings = renderHook(() => useDevelopmentMode(42));
		expect(settings.result.current[0]).toBe(true);
		act(() => settings.result.current[1](false));
		settings.unmount();
		expect(renderHook(() => useDevelopmentMode(42)).result.current[0]).toBe(false);
	});
});
