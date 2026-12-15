import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/shared/api/api-error';
import { arcadeApi } from '../api/arcade.api';
import { ARCADE_MESSAGES as M } from '../configurations/messages.const';
import type { ArcadeItemResponse } from '../models/response/arcade.response';
import ArcadeHomeContainer from './arcade-home.container';
import ArcadeHistoryContainer from './arcade-history.container';
import ArcadeSummaryContainer from './arcade-summary.container';

const topic = {
	id: 2,
	name: 'Prime numbers',
	subject: 'Maths',
	grade: 'Grade 6',
	challengeCount: 8,
	reviewCount: 1,
	lastPlayedAt: null,
	activeSessionId: null,
};

function mistake(position: number, prompt: string): ArcadeItemResponse {
	return {
		position,
		isRetry: false,
		game: 'odd',
		prompt,
		slots: 1,
		steps: [],
		choices: [
			{ id: 0, text: 'Seven' },
			{ id: 1, text: 'Nine' },
		],
		feedback: {
			position,
			answer: [0],
			correct: false,
			solution: [1],
			explanation: 'Nine is 3 × 3.',
		},
	};
}

function renderAt(path: string) {
	render(
		<QueryClientProvider
			client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
		>
			<MemoryRouter initialEntries={[path]}>
				<Routes>
					<Route path="/arcade" element={<ArcadeHomeContainer />} />
					<Route path="/arcade/history" element={<ArcadeHistoryContainer />} />
					<Route
						path="/arcade/sessions/:sessionId/summary"
						element={<ArcadeSummaryContainer />}
					/>
					<Route path="/arcade/sessions/:sessionId" element={<p>Session page</p>} />
				</Routes>
			</MemoryRouter>
		</QueryClientProvider>,
	);
}

describe('Arcade home', () => {
	beforeEach(() => {
		vi.spyOn(arcadeApi, 'treasure').mockResolvedValue({
			version: 0,
			stars: [0, 0, 0, 0, 0],
			coins: [[], [], [], [], []],
			ended: false,
			run: null,
		});
	});
	it('shows saved island and earned stars independently of the topic catalogue', async () => {
		vi.spyOn(arcadeApi, 'topics').mockResolvedValue([]);
		vi.mocked(arcadeApi.treasure).mockResolvedValue({
			version: 4,
			stars: [7, 5, 0, 0, 0],
			coins: [[0, 1, 2], [], [], [], []],
			ended: false,
			run: { level: 2, stage: 1, misses: [0, 0, 0] },
		});
		renderAt('/arcade');
		expect(await screen.findByText(M.savedIsland(3))).toBeInTheDocument();
		expect(screen.getByText(M.stars(5, 15))).toBeInTheDocument();
	});
	it('keeps the game and topic links when the cloud save fails', async () => {
		vi.mocked(arcadeApi.treasure).mockRejectedValue(new Error('offline'));
		vi.spyOn(arcadeApi, 'topics').mockResolvedValue([topic]);
		renderAt('/arcade');
		expect(await screen.findByText(M.cloudError)).toBeInTheDocument();
		expect(await screen.findByText(topic.name)).toBeInTheDocument();
		expect(screen.getByRole('link', { name: /Treasure Island/ })).toHaveAttribute(
			'href',
			'/arcade/treasure-island',
		);
	});

	afterEach(() => vi.restoreAllMocks());

	it('keeps the standalone game available when topic practice fails to load', async () => {
		vi.spyOn(arcadeApi, 'topics').mockRejectedValue(new Error('offline'));
		renderAt('/arcade');
		expect(await screen.findByText(M.loadError)).toBeInTheDocument();
		expect(screen.getByRole('link', { name: /Treasure Island/ })).toHaveAttribute(
			'href',
			'/arcade/treasure-island',
		);
	});

	it('links directly to each unfinished session and filters without repeating topics', async () => {
		const user = userEvent.setup();
		vi.spyOn(arcadeApi, 'topics').mockResolvedValue([
			{ ...topic, id: 1, name: 'Fractions', activeSessionId: 11, reviewCount: 0 },
			{ ...topic, activeSessionId: 12 },
		]);
		renderAt('/arcade');
		const resume = (name: string) => ({ name: `${M.resume} · ${name}` });
		expect(await screen.findByRole('link', resume('Fractions'))).toHaveAttribute(
			'href',
			'/arcade/sessions/11',
		);
		expect(screen.getByRole('link', resume(topic.name))).toHaveAttribute(
			'href',
			'/arcade/sessions/12',
		);
		expect(screen.getAllByText(topic.name)).toHaveLength(1);
		await user.click(screen.getByRole('button', { name: M.needsReview }));
		expect(screen.queryByText('Fractions')).not.toBeInTheDocument();
		expect(screen.getByText(topic.name)).toBeInTheDocument();
	});

	it('distinguishes an empty review list from an empty catalogue', async () => {
		const user = userEvent.setup();
		vi.spyOn(arcadeApi, 'topics').mockResolvedValue([{ ...topic, reviewCount: 0 }]);
		renderAt('/arcade');
		await screen.findByText(topic.name);
		await user.click(screen.getByRole('button', { name: M.needsReview }));
		expect(screen.getByText(M.caughtUp)).toBeInTheDocument();
		expect(screen.queryByText(M.emptyTitle)).not.toBeInTheDocument();
	});
});

describe('Arcade summary', () => {
	afterEach(() => vi.restoreAllMocks());

	it('says which mistakes were corrected in the retry round', async () => {
		vi.spyOn(arcadeApi, 'topic').mockResolvedValue(topic);
		vi.spyOn(arcadeApi, 'summary').mockResolvedValue({
			id: 4,
			topicId: 2,
			finishedAt: '2026-12-14T10:00:00Z',
			total: 8,
			firstCorrect: 6,
			corrected: 1,
			remaining: 1,
			mistakes: [
				mistake(0, 'Which is not prime?'),
				{ ...mistake(3, 'Three times three is ___.'), game: 'recall' },
			],
			correctedPositions: [0],
		});
		renderAt('/arcade/sessions/4/summary');
		const first = (await screen.findByRole('heading', { name: 'Which is not prime?' })).closest(
			'article',
		)!;
		expect(within(first).getByText(M.correctedBadge)).toBeInTheDocument();
		// A Recall space is drawn as a line and read as "blank", never as underscores.
		const second = screen
			.getByRole('heading', { name: /^Three times three is blank/ })
			.closest('article')!;
		expect(second).not.toHaveTextContent('___');
		expect(within(second).getByText(M.stillToReview)).toBeInTheDocument();
		expect(await screen.findByRole('button', { name: M.review(1) })).toBeEnabled();
		expect(screen.getAllByRole('article')).toEqual([second, first]);
		expect(first.querySelector('details')).not.toHaveAttribute('open');
		expect(second.querySelector('details')).toHaveAttribute('open');
	});

	it('returns to an unfinished session', async () => {
		vi.spyOn(arcadeApi, 'summary').mockRejectedValue(
			new ApiError({ status: 409, title: 'Conflict', message: 'Finish practice first.' }),
		);
		renderAt('/arcade/sessions/4/summary');
		expect(await screen.findByText('Session page')).toBeInTheDocument();
	});
});

describe('Arcade history', () => {
	afterEach(() => vi.restoreAllMocks());

	it('filters by topic from the address and names each topic', async () => {
		vi.spyOn(arcadeApi, 'topics').mockResolvedValue([topic]);
		const history = vi.spyOn(arcadeApi, 'history').mockResolvedValue({
			items: [
				{
					id: 9,
					topicId: 2,
					finishedAt: '2026-12-14T10:00:00Z',
					total: 8,
					firstCorrect: 6,
					corrected: 2,
				},
				{
					id: 8,
					topicId: 5,
					finishedAt: '2026-12-13T10:00:00Z',
					total: 8,
					firstCorrect: 8,
					corrected: 0,
				},
			],
			totalCount: 2,
			page: 1,
			pageSize: 20,
		});
		renderAt('/arcade/history?topic=2');
		expect(
			await screen.findByText('Prime numbers', { selector: 'strong' }),
		).toBeInTheDocument();
		expect(screen.getByText(M.unknownTopic)).toBeInTheDocument();
		expect(screen.getByText(M.correctedCount(2))).toBeInTheDocument();
		expect(history).toHaveBeenCalledWith(2, { page: 1, pageSize: 20 }, expect.anything());
		expect(within(screen.getAllByRole('list').at(-1)!).getAllByRole('link')[0]).toHaveAttribute(
			'href',
			'/arcade/sessions/9/summary',
		);
	});

	it('clears the topic and page together from filtered history', async () => {
		const user = userEvent.setup();
		vi.spyOn(arcadeApi, 'topics').mockResolvedValue([topic]);
		const history = vi.spyOn(arcadeApi, 'history').mockResolvedValue({
			items: [],
			totalCount: 0,
			page: 1,
			pageSize: 20,
		});
		renderAt('/arcade/history?topic=2&page=3');
		await screen.findByText(M.historyFilteredEmpty);
		expect(history).toHaveBeenCalledWith(2, { page: 3, pageSize: 20 }, expect.anything());
		await user.click(
			await screen.findByRole('button', {
				name: 'Remove ' + M.topicFilter + ': ' + topic.name,
			}),
		);
		await waitFor(() =>
			expect(history).toHaveBeenLastCalledWith(
				undefined,
				{ page: 1, pageSize: 20 },
				expect.anything(),
			),
		);
		expect(await screen.findByText(M.historyEmpty)).toBeInTheDocument();
	});

	it('invites a first session when there is no history', async () => {
		vi.spyOn(arcadeApi, 'topics').mockResolvedValue([]);
		vi.spyOn(arcadeApi, 'history').mockResolvedValue({
			items: [],
			totalCount: 0,
			page: 1,
			pageSize: 20,
		});
		renderAt('/arcade/history');
		expect(await screen.findByText(M.historyEmpty)).toBeInTheDocument();
	});
});
