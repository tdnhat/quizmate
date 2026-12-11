// Stand-in for `@/shared/ui/select` in component tests: Radix Select needs layout APIs jsdom lacks.
// Use with `vi.mock('@/shared/ui/select', () => import('@/test/mock-select'))`. The trigger renders a
// native <select> carrying the trigger's label; each item also renders as an `option` button.
import { createContext, type PropsWithChildren, useContext } from 'react';

interface SelectCtx {
	value?: string;
	onValueChange?: (value: string) => void;
	disabled?: boolean;
}

const Ctx = createContext<SelectCtx>({});

export function Select({ value, onValueChange, disabled, children }: PropsWithChildren<SelectCtx>) {
	return <Ctx.Provider value={{ value, onValueChange, disabled }}>{children}</Ctx.Provider>;
}

export function SelectTrigger({
	id,
	'aria-label': ariaLabel,
}: PropsWithChildren<{ id?: string; 'aria-label'?: string }>) {
	const ctx = useContext(Ctx);
	return (
		<select
			id={id}
			aria-label={ariaLabel}
			value={ctx.value ?? ''}
			disabled={ctx.disabled}
			onChange={(event) => ctx.onValueChange?.(event.target.value)}
		>
			<option value="" />
			{ctx.value ? <option value={ctx.value}>{ctx.value}</option> : null}
		</select>
	);
}

export function SelectValue() {
	return null;
}

export function SelectContent({ children }: PropsWithChildren) {
	return <>{children}</>;
}

export function SelectGroup({ children }: PropsWithChildren) {
	return <>{children}</>;
}

export function SelectItem({ value, children }: PropsWithChildren<{ value: string }>) {
	const ctx = useContext(Ctx);
	return (
		<button
			type="button"
			role="option"
			aria-selected={ctx.value === value}
			disabled={ctx.disabled}
			onClick={() => ctx.onValueChange?.(value)}
		>
			{children}
		</button>
	);
}
