import { ADMIN_MESSAGES } from '../configurations/messages.const';
import { describe, expect, it } from 'vitest';
import { managementFilter, readPage, resultFilter, toResultRow } from './admin-list.mapper';
describe('admin lists', () => {
	it('keeps a failed result filter distinct from all results', () => {
		expect(resultFilter(new URLSearchParams('result=failed&pageSize=50&page=2'))).toMatchObject(
			{
				isPassed: false,
				pageSize: 50,
				page: 2,
			},
		);
		expect(resultFilter(new URLSearchParams('result=passed')).isPassed).toBe(true);
		expect(resultFilter(new URLSearchParams('result=invalid')).isPassed).toBeUndefined();
	});

	it('validates the page offset against the selected size on both admin lists', () => {
		for (const parse of [managementFilter, resultFilter]) {
			expect(parse(new URLSearchParams('pageSize=500')).pageSize).toBe(20);
			expect(parse(new URLSearchParams('pageSize=100&page=21474837')).page).toBe(1);
		}
	});

	it('preserves private and published filters when paging', () => {
		expect(
			managementFilter(
				new URLSearchParams(
					'page=2&visibility=private&status=Published&search=+Math+&sort=title',
				),
			),
		).toMatchObject({
			page: 2,
			isPublic: false,
			status: 'Published',
			search: 'Math',
			sortBy: 'title',
			isDescending: false,
		});
	});
	it('rejects invalid offsets and unsupported statuses', () => {
		for (const page of ['-1', '0', '1.1', '2147483647'])
			expect(readPage(new URLSearchParams({ page }))).toBe(1);
		expect(
			managementFilter(new URLSearchParams('status=PublishedCopy')).status,
		).toBeUndefined();
	});
	it('uses the display name or the numbered student label', () => {
		expect(ADMIN_MESSAGES.studentName(4, ' Ada ')).toBe('Ada');
		expect(ADMIN_MESSAGES.studentName(4, '  ')).toBe('Student #4');
		expect(ADMIN_MESSAGES.studentName(4)).toBe('Student #4');
	});
	it('keeps the row fields and discards withheld scores', () => {
		const raw = {
			id: 1,
			userId: 24,
			attemptedAt: '2026-12-13T00:00:00Z',
			quizId: 3,
			quizTitle: 'Math',
			score: 1.5,
			maxScore: 2,
			answersRevealed: false,
			source: 'Assignment',
		};
		expect(toResultRow({...raw,isPassed:true}).isPassed).toBeUndefined();
		expect(toResultRow({...raw,isPassed:false,answersRevealed:true}).isPassed).toBe(false);
		expect(toResultRow(raw)).toEqual({
			id: 1,
			userId: 24,
			title: 'Math',
			attemptedAt: raw.attemptedAt,
			source: 'Assignment',
			grade: null,
		});
		expect(toResultRow({ ...raw, scoreOnly:true }).grade).toEqual({score:1.5,maxScore:2});
		expect(toResultRow({ ...raw, answersRevealed: true }).grade).toEqual({
			score: 1.5,
			maxScore: 2,
		});
	});
});
