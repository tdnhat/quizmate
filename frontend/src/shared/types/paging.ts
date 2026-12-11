export interface PagingResult<T> {
	items: T[];
	totalCount: number;
	page: number;
	pageSize: number;
}

export interface PagingParams {
	page?: number;
	pageSize?: number;
}
