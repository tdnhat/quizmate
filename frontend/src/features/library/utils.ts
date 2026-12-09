import { QuizQueryParams } from './types';

export const buildQueryString = (params: QuizQueryParams): string => {
  const queryParams = new URLSearchParams();
  
  if (params.page) queryParams.append('page', params.page.toString());
  if (params.pageSize) queryParams.append('pageSize', params.pageSize.toString());
  if (params.search) queryParams.append('search', params.search);
  if (params.difficulty) queryParams.append('difficulty', params.difficulty);
  if (params.duration !== undefined) queryParams.append('duration', params.duration.toString());
  if (params.sortBy) queryParams.append('sortBy', params.sortBy);
  if (params.isDescending !== undefined) queryParams.append('isDescending', params.isDescending.toString());
  
  return queryParams.toString();
};

export const formatDate = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString();
};
