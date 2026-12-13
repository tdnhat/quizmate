// Vitest setup: DOM matchers (`toBeInTheDocument`, `toHaveAccessibleName`, …) for Testing Library.
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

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
