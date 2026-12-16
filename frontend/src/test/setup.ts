// Vitest setup: DOM matchers (`toBeInTheDocument`, `toHaveAccessibleName`, …) for Testing Library.
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';
import { transferableAbortController } from 'node:util';

// Existing accessibility fixtures assert the English translation.
if (typeof window !== 'undefined') window.localStorage.setItem('quizmate-language', 'en');

// React Router supplies a jsdom signal to Node's Request. Bridge cancellation
// without changing the DOM's AbortController used by event listeners.
globalThis.Request = class extends Request {
	constructor(input: RequestInfo | URL, init?: RequestInit) {
		const signal = init?.signal;
		if (!signal || !(signal instanceof window.AbortSignal)) {
			super(input, init);
			return;
		}
		const controller = transferableAbortController();
		if (signal.aborted) controller.abort(signal.reason);
		else signal.addEventListener('abort', () => controller.abort(signal.reason), { once: true });
		super(input, { ...init, signal: controller.signal });
	}
};

afterEach(() => {
	cleanup();
});

if (typeof Element !== 'undefined') {
	// jsdom has no layout boxes, so the SDK needs a CSS-based visibility check for focus.
	Element.prototype.checkVisibility ??= function () {
		const style = getComputedStyle(this);
		if (style.display === 'none' || style.visibility !== 'visible') return false;
		for (let node = this.parentElement; node; node = node.parentElement) {
			if (getComputedStyle(node).display === 'none') return false;
		}
		return true;
	};

	if (!Element.prototype.hasPointerCapture) {
		Element.prototype.hasPointerCapture = () => false;
	}
	if (!Element.prototype.setPointerCapture) {
		Element.prototype.setPointerCapture = () => {};
	}
	if (!Element.prototype.releasePointerCapture) {
		Element.prototype.releasePointerCapture = () => {};
	}
	if (!Element.prototype.scrollIntoView) {
		Element.prototype.scrollIntoView = () => {};
	}
}
