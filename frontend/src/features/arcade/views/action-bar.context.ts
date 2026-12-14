import { createContext } from 'react';

/** The session page's sticky bottom bar. Boards and feedback render their actions into it. */
export const ActionBarTarget = createContext<HTMLElement | null>(null);
