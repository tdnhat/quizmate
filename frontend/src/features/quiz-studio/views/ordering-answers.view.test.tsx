import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { QUIZ_STUDIO_MESSAGES as M } from '../configurations/messages.const';
import { OrderingAnswersView } from './ordering-answers.view';

describe('OrderingAnswersView', () => {
	it('scrolls a long list near the touch boundary and stops on cancel without writing a move', async () => {
		const onMove = vi.fn();
		const rows = Array.from({ length: 25 }, (_, i) => ({ id: String(i), input: <input /> }));
		const view = render(
			<div style={{ overflowY: 'auto' }}>
				<OrderingAnswersView rows={rows} disabled={false} onMove={onMove} />
			</div>,
		);
		const scroller = view.container.firstElementChild as HTMLElement;
		vi.spyOn(scroller, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 320, 480));
		const handle = screen.getByRole('button', { name: M.ordering.handle(1) });
		const original = Object.getOwnPropertyDescriptor(document, 'elementFromPoint');
		Object.defineProperty(document, 'elementFromPoint', { configurable: true, value: () => handle });
		Object.defineProperty(handle, 'setPointerCapture', { configurable: true, value: vi.fn() });
		const touch = (type: string) => fireEvent(handle, Object.assign(
			new MouseEvent(type, { bubbles: true, button: 0, clientX: 30, clientY: 465 }),
			{ pointerId: 2, pointerType: 'touch', isPrimary: true },
		));
		try {
			touch('pointerdown');
			touch('pointermove');
			await waitFor(() => expect(scroller.scrollTop).toBeGreaterThan(0));
			touch('pointercancel');
			const stopped = scroller.scrollTop;
			await new Promise((resolve) => window.requestAnimationFrame(resolve));
			expect(scroller.scrollTop).toBe(stopped);
			expect(onMove).not.toHaveBeenCalled();
		} finally {
			view.unmount();
			if (original) Object.defineProperty(document, 'elementFromPoint', original);
			else Reflect.deleteProperty(document, 'elementFromPoint');
		}
	});

	it('moves only on a valid drop and resolves the source by key at release', () => {
		const onMove = vi.fn();
		const rows = ['a', 'b', 'c'].map((id) => ({ id, input: <input aria-label={id} /> }));
		const view = render(<OrderingAnswersView rows={rows} disabled={false} onMove={onMove} />);
		const handle = screen.getByRole('button', { name: M.ordering.handle(1) });
		const destination = screen.getByRole('textbox', { name: 'c' });
		const original = Object.getOwnPropertyDescriptor(document, 'elementFromPoint');
		const hit = vi.fn(() => destination);
		Object.defineProperty(document, 'elementFromPoint', { configurable: true, value: hit });
		Object.defineProperty(handle, 'setPointerCapture', { configurable: true, value: vi.fn() });
		const pointer = (type: string) => fireEvent(handle, Object.assign(
			new MouseEvent(type, { bubbles: true, button: 0 }), { pointerId: 1, isPrimary: true },
		));
		try {
			pointer('pointerdown');
			pointer('pointermove');
			fireEvent.keyDown(handle, { key: 'Escape' });
			pointer('pointerup');
			pointer('pointerdown');
			pointer('pointercancel');
			pointer('pointerup');
			pointer('pointerdown');
			hit.mockReturnValueOnce(document.body);
			pointer('pointerup');
			pointer('pointerdown');
			hit.mockReturnValueOnce(handle);
			pointer('pointerup');
			expect(onMove).not.toHaveBeenCalled();

			pointer('pointerdown');
			pointer('pointermove');
			const inserted = { id: 'new', input: <input /> };
			view.rerender(<OrderingAnswersView rows={[inserted, ...rows]} disabled={false} onMove={onMove} />);
			expect(onMove).not.toHaveBeenCalled();
			pointer('pointerup');
			expect(onMove).toHaveBeenCalledTimes(1);
			expect(onMove).toHaveBeenCalledWith(1, 3);
		} finally {
			if (original) Object.defineProperty(document, 'elementFromPoint', original);
			else Reflect.deleteProperty(document, 'elementFromPoint');
		}
	});
});
