import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { curriculumApi } from '@/features/curriculum';
import { quizStudioApi } from '../api/quiz-studio.api';
import { QUIZ_STUDIO_MESSAGES as M } from '../configurations/messages.const';
import { CreateQuizPage } from './quiz-studio.container';

vi.mock('@/shared/auth/use-session', () => ({
	useSession: () => ({ user: { id: 12, role: 'Student' } }),
}));

afterEach(() => { vi.restoreAllMocks(); });

function renderChooser() {
	const create = vi.spyOn(quizStudioApi, 'createDraft').mockRejectedValue(new Error('Unexpected save'));
	vi.spyOn(curriculumApi, 'listCurriculums').mockResolvedValue([]);
	const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
	const router = createMemoryRouter([{ path: '/quizzes/create', element: <CreateQuizPage /> }],
		{ initialEntries: ['/quizzes/create'] });
	render(<QueryClientProvider client={client}><RouterProvider router={router} /></QueryClientProvider>);
	return create;
}

it('opens AI without creating a draft or asking to overwrite a blank editor', async () => {
	const user = userEvent.setup();
	const create = renderChooser();
	await user.click(screen.getByRole('button', { name: M.aiGenerateButton }));
	expect(await screen.findByRole('complementary', { name: M.aiDialog.title })).toBeVisible();
	expect(document.getElementById('ai-confirm-overwrite')).toBeNull();
	expect(create).not.toHaveBeenCalled();
});

it('opens a private editor without a bank link for a student', async () => {
	const user = userEvent.setup();
	const create = renderChooser();
	expect(document.querySelector('a[href*="tab=bank"]')).toBeNull();
	await user.click(screen.getByRole('button', { name: /Write questions|Tự soạn câu hỏi/ }));
	expect(await screen.findByRole('checkbox', { name: M.fields.visibility })).not.toBeChecked();
	expect(create).not.toHaveBeenCalled();
});
