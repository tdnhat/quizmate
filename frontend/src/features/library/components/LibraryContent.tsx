import { useEffect } from "react";
import { useLibraryContext, QuizList, useLibraryQuizzesQuery } from "../index";
import LibraryBreadcrumb from "./LibraryBreadcrumb";
import LibraryHeader from "./LibraryHeader";
import LibraryTabs from "./LibraryTabs";
import LibraryFilterBar from "./LibraryFilterBar";
import HostedSessionsList from "./HostedSessionsList";
import Pagination from "@/components/shared/components/Pagination";

const LibraryContent = () => {
    const { activeTab, queryParams, updateQueryParams } = useLibraryContext();
    const { data: quizPage, isLoading, error } = useLibraryQuizzesQuery(queryParams);
    const totalPages = quizPage ? Math.ceil(quizPage.totalCount / quizPage.pageSize) : 0;

    useEffect(() => {
        const lastPage = Math.max(1, totalPages);
        if (quizPage && quizPage.page > lastPage) {
            updateQueryParams({ page: lastPage });
        }
    }, [quizPage, totalPages, updateQueryParams]);

    const handlePageChange = (page: number) => {
        updateQueryParams({ page });
        window.scrollTo(0, 0);
    };

    // Move on top of the page
    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    return (
        <div className="space-y-6">
            <LibraryBreadcrumb />
            <LibraryHeader />
            <LibraryTabs className="mb-6" />

            {activeTab === "sessions" ? (
                <HostedSessionsList />
            ) : (
                <>
                    <LibraryFilterBar />

                    <QuizList
                        quizzes={quizPage?.items ?? []}
                        isLoading={isLoading}
                        error={error instanceof Error ? error : null}
                    />

                    <Pagination
                        currentPage={quizPage?.page ?? 1}
                        totalPages={totalPages}
                        onPageChange={handlePageChange}
                    />
                </>
            )}
        </div>
    );
};

export default LibraryContent; 