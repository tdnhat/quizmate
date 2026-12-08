export interface User {
    id: number;
    email: string;
    avatarUrl: string;
    userName: string;
    displayName: string;
    phoneNumber: string;
    role: string;
    savedQuizzes: string[];
    completedQuizzes: string[];
    createdQuizzes: string[];
    // teams: string[];
}