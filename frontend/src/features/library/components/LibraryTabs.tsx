import { QuizStatus } from "@/types/quiz";
import { useLibraryContext } from "../context/LibraryContext";
import { LibraryTab } from "../types";
import { cn } from "@/lib/utils";

interface LibraryTabsProps {
    className?: string;
}

const STATUS_FILTERS: Array<{ value: QuizStatus | undefined; label: string }> = [
    { value: undefined, label: "All" },
    { value: "Published", label: "Published" },
    { value: "Draft", label: "Drafts" },
    { value: "Archived", label: "Archived" },
];

const LibraryTabs = ({ className = "" }: LibraryTabsProps) => {
    const { activeTab, setActiveTab, queryParams, updateQueryParams } =
        useLibraryContext();

    const tabs: { key: LibraryTab; label: string }[] = [
        { key: "my-quizzes", label: "Created" },
        { key: "saved", label: "Saved" },
        { key: "sessions", label: "Phiên đã tổ chức" },
    ];

    return (
        <div className={`space-y-3 ${className}`}>
            <div className="border-b">
                <div className="flex w-full md:w-auto md:inline-flex">
                    {tabs.map((tab) => (
                        <button
                            key={tab.key}
                            onClick={() => setActiveTab(tab.key)}
                            className={`
                                flex-1 md:flex-initial
                                px-4 py-2 
                                border-b-2 
                                font-medium 
                                text-sm 
                                text-center 
                                cursor-pointer 
                                ${activeTab === tab.key
                                    ? "border-cyan-500 border-b-3 text-cyan-600 font-semibold"
                                    : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                                } 
                                transition-colors duration-200
                                md:min-w-[120px]
                            `}
                            aria-current={
                                activeTab === tab.key ? "page" : undefined
                            }
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            {activeTab === "my-quizzes" && (
                <div className="flex flex-wrap items-center gap-2">
                    {STATUS_FILTERS.map((filter) => {
                        const active = queryParams.status === filter.value;
                        return (
                            <button
                                key={filter.label}
                                type="button"
                                onClick={() =>
                                    updateQueryParams({
                                        status: filter.value,
                                        page: 1,
                                    })
                                }
                                className={cn(
                                    "px-3 py-1 rounded-full text-xs font-medium border cursor-pointer transition-colors",
                                    active
                                        ? "bg-cyan-600 text-white border-cyan-600"
                                        : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                                )}
                            >
                                {filter.label}
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default LibraryTabs;
