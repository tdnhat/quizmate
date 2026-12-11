import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/features/auth/hooks/useAuth";
import DotLoader from "@/components/shared/components/loaders/DotLoader";
import HomeLayout from "@/layouts/HomeLayout";
import HomePage from "@/pages/home/HomePage";
import LibraryPage from "@/pages/home/LibraryPage";
import QuizzesPage from "@/pages/home/quizzes/QuizzesPage";
import CreateQuizPage from "@/pages/home/quizzes/CreateQuizPage";
import CategoryDetailPage from "@/pages/home/categories/CategoryDetailPage";
import QuizDetailPage from "@/pages/home/quizzes/QuizDetailPage";
import TakeQuizPage from "@/pages/home/quizzes/TakeQuizPage";
import HostQuizPage from "@/pages/home/quizzes/HostQuizPage";
import QuizSessionReportPage from "@/pages/home/quizzes/QuizSessionReportPage";
import QuizResultsPage from "@/pages/home/quizzes/QuizResultsPage";
import AllCategoriesPage from "@/pages/home/categories/AllCategoriesPage";
import AllQuizzesPage from "@/pages/home/quizzes/AllQuizzesPage";
import CategoriesPage from "@/pages/home/categories/CategoriesPage";
import SettingsPage from "@/pages/home/SettingsPage";
import EditQuizPage from "@/pages/home/quizzes/EditQuizPage";
import CategoryManagementPage from "@/pages/admin/CategoryManagementPage";
export const AuthenticatedApp = () => {
    const { isAuthenticated, isLoading } = useAuth();
    const location = useLocation();

    if (isLoading) {
        return (
            <div className="flex h-screen w-screen items-center justify-center">
                <DotLoader />
            </div>
        );
    }

    if (!isAuthenticated) {
        return (
            <Navigate to="/login" state={{ from: location.pathname }} replace />
        );
    }

    return (
        <Routes>
            <Route element={<HomeLayout />}>
                <Route path="/home" element={<HomePage />} />
                <Route path="/library" element={<LibraryPage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="/quizzes" element={<QuizzesPage />} />
                <Route path="/quizzes/all" element={<AllQuizzesPage />} />
                <Route path="/quizzes/create" element={<CreateQuizPage />} />
                <Route path="/quizzes/:id/edit" element={<EditQuizPage />} />
                <Route
                    path="/admin/categories"
                    element={<CategoryManagementPage />}
                />
                <Route path="/categories" element={<CategoriesPage />} />
                <Route path="/categories/all" element={<AllCategoriesPage />} />
                <Route
                    path="/categories/:slug"
                    element={<CategoryDetailPage />}
                />
                <Route path="quizzes/id/:quizId" element={<QuizDetailPage />} />
                <Route
                    path="quizzes/id/:quizId/take"
                    element={<TakeQuizPage />}
                />
                <Route
                    path="quizzes/id/:quizId/host"
                    element={<HostQuizPage />}
                />
                <Route
                    path="/quiz-sessions/:sessionId/report"
                    element={<QuizSessionReportPage />}
                />
                <Route
                    path="quizzes/id/:quizId/results/:resultId"
                    element={<QuizResultsPage />}
                />
                <Route path="quizzes/*" element={<Navigate to="/404" replace />} />
            </Route>
        </Routes>
    );
};
