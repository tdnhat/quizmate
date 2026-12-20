import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect } from 'vitest';
import { M } from '../configurations/messages.const';
import { SkillsView, MistakesView } from './skills.view';
import { HeatmapView } from './heatmap.view';

describe('Learning feedback', () => {
	it('shows the filtered empty state when the filter can be cleared', () => {
		render(
			<MemoryRouter>
				<MistakesView rows={[]} onClear={() => {}} />
			</MemoryRouter>,
		);
		expect(screen.getByText(M.clean)).toBeInTheDocument();
	});
	it('shows processing only for a selected subject with pending results', () => {
		const data = {
			studentId: 1,
			hasAttempts: false,
			hasPendingAnalytics: true,
			overallMastery: 0,
			strengths: [],
			weaknesses: [],
			items: [],
		};
		const { rerender } = render(
			<MemoryRouter>
				<SkillsView data={data} />
				<MistakesView rows={[]} />
			</MemoryRouter>,
		);
		expect(screen.getByText(M.chooseSubject)).toBeInTheDocument();
		expect(screen.queryByText(M.startHint)).not.toBeInTheDocument();
		expect(screen.queryByText(M.pending)).not.toBeInTheDocument();
		expect(screen.getByText(M.noMistakes)).toBeInTheDocument();
		rerender(
			<MemoryRouter>
				<SkillsView subject={5} data={data} />
			</MemoryRouter>,
		);
		expect(screen.getByText(M.pending)).toBeInTheDocument();
		rerender(
			<MemoryRouter>
				<SkillsView subject={5} data={{ ...data, hasPendingAnalytics: false }} />
			</MemoryRouter>,
		);
		expect(screen.getByText(M.empty)).toBeInTheDocument();
	});
	it('distinguishes a missing score from a recorded zero', () => {
		render(
			<HeatmapView
				data={{
					classroomId: 1,
					weakestTopics: [],
					topics: [{ topicId: 1, topicName: 'Geometry', averageMastery: 0 }],
					students: [
						{ studentId: 1, displayName: 'Ada', userName: 'ada', cells: [] },
						{
							studentId: 2,
							displayName: 'Max',
							userName: 'max',
							cells: [{ topicId: 1, masteryScore: 0, totalAttempted: 2 }],
						},
					],
				}}
			/>,
		);
		expect(screen.getByText(M.noData)).toBeInTheDocument();
		expect(screen.getByRole('button', { name: /Max.*Geometry.*0%.*2/ })).toBeInTheDocument();
		expect(screen.queryByRole('button', { name: /Ada/ })).toBeNull();
		expect(screen.getByText('0%', { selector: 'strong' })).toBeInTheDocument();
	});
});
