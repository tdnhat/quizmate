import { QUESTION_BANK_ENDPOINTS } from '@/config/api-endpoints';
import type { SaveQuizDraftResponse } from '@/features/quiz-studio';
import { httpClient } from '@/shared/api/http-client';
import type { PagingResult } from '@/shared/types/paging';
import type { Filters, Item, ImportRequest, Matrix, SaveItem } from '../models/question-bank';

export const bankApi = {
	async list(filters: Filters) {
		return (
			await httpClient.get<PagingResult<Item>>(QUESTION_BANK_ENDPOINTS.list, {
				params: { pageSize: 10, ...filters },
			})
		).data;
	},
	async detail(id: number) {
		return (await httpClient.get<Item>(QUESTION_BANK_ENDPOINTS.item(id))).data;
	},
	async create(input: SaveItem) {
		return (await httpClient.post<number>(QUESTION_BANK_ENDPOINTS.list, input)).data;
	},
	async update(id: number, input: SaveItem) {
		return (await httpClient.put<number>(QUESTION_BANK_ENDPOINTS.item(id), input)).data;
	},
	async remove(id: number) {
		await httpClient.delete(QUESTION_BANK_ENDPOINTS.item(id));
	},
	async generate(input: Matrix) {
		return (await httpClient.post<number>(QUESTION_BANK_ENDPOINTS.generate, input)).data;
	},
	async importItems(id: number, input: ImportRequest) {
		return (
			await httpClient.post<SaveQuizDraftResponse>(
				QUESTION_BANK_ENDPOINTS.importItems(id),
				input,
			)
		).data;
	},
};
