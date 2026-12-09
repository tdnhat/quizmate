export interface SavedQuizResponse {
  isSaved: boolean;
}

export type LibraryTab = 'saved' | 'my-quizzes';

export interface QuizQueryParams {
  page?: number;
  pageSize?: number;
  search?: string;
  sortBy?: string;
  isDescending?: boolean;
  tab?: LibraryTab;
  timeFrame?: string;
  quizType?: string;
  difficulty?: string;
  duration?: number;
} 