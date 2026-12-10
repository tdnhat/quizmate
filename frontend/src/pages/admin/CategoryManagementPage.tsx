import { useState } from "react";
import { Navigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { FolderTree, Plus, Search } from "lucide-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import {
    createCategory,
    deleteCategory,
    getCategories,
    getManageCategories,
    reorderCategories,
    toggleActiveCategory,
    toggleFeaturedCategory,
    updateCategory,
} from "@/api/category";
import { Category, CategoryPayload } from "@/types/category";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import Pagination from "@/components/shared/components/Pagination";
import { CategoryAdminTable } from "@/features/categories/components/admin/CategoryAdminTable";
import { CategoryFormDialog } from "@/features/categories/components/admin/CategoryFormDialog";
import { CategoryDeleteDialog } from "@/features/categories/components/admin/CategoryDeleteDialog";

const CategoryManagementPage = () => {
    const { user } = useAuth();
    const queryClient = useQueryClient();

    const [page, setPage] = useState(1);
    const [search, setSearch] = useState("");
    const [activeFilter, setActiveFilter] = useState<"all" | "active" | "inactive">("all");
    const [formOpen, setFormOpen] = useState(false);
    const [editingCategory, setEditingCategory] = useState<Category | null>(null);
    const [deletingCategory, setDeletingCategory] = useState<Category | null>(null);

    const isAdmin = user?.role?.toLowerCase() === "admin";

    const { data: managePage, isLoading } = useQuery({
        queryKey: ["manage-categories", page, search, activeFilter],
        queryFn: () =>
            getManageCategories({
                page,
                pageSize: 15,
                search: search.trim() || undefined,
                isActive:
                    activeFilter === "all"
                        ? undefined
                        : activeFilter === "active",
            }),
        enabled: isAdmin,
    });

    const { data: activeCategories = [] } = useQuery({
        queryKey: ["categories"],
        queryFn: getCategories,
        enabled: isAdmin,
    });

    const invalidateAll = () => {
        queryClient.invalidateQueries({ queryKey: ["manage-categories"] });
        queryClient.invalidateQueries({ queryKey: ["categories"] });
    };

    const saveMutation = useMutation({
        mutationFn: async ({
            payload,
            id,
        }: {
            payload: CategoryPayload;
            id?: number;
        }) => (id ? updateCategory(id, payload) : createCategory(payload)),
        onSuccess: (_, variables) => {
            toast.success(
                variables.id ? "Category updated." : "Category created."
            );
            setFormOpen(false);
            setEditingCategory(null);
            invalidateAll();
        },
        onError: (err: unknown) => {
            toast.error(
                err instanceof Error ? err.message : "Failed to save category."
            );
        },
    });

    const toggleFeaturedMutation = useMutation({
        mutationFn: (id: number) => toggleFeaturedCategory(id),
        onSuccess: () => {
            toast.success("Featured status updated.");
            invalidateAll();
        },
    });

    const toggleActiveMutation = useMutation({
        mutationFn: (id: number) => toggleActiveCategory(id),
        onSuccess: (updated) => {
            toast.success(
                updated.isActive ? "Category activated." : "Category deactivated."
            );
            invalidateAll();
        },
    });

    const reorderMutation = useMutation({
        mutationFn: reorderCategories,
        onSuccess: () => {
            invalidateAll();
        },
    });

    const deleteMutation = useMutation({
        mutationFn: ({
            id,
            reassignToCategoryId,
        }: {
            id: number;
            reassignToCategoryId?: number;
        }) => deleteCategory(id, reassignToCategoryId),
        onSuccess: () => {
            toast.success("Category deleted.");
            setDeletingCategory(null);
            invalidateAll();
        },
        onError: (err: unknown) => {
            toast.error(
                err instanceof Error ? err.message : "Failed to delete category."
            );
        },
    });

    if (!isAdmin) {
        return <Navigate to="/home" replace />;
    }

    const items = managePage?.items ?? [];
    const totalPages = managePage
        ? Math.ceil(managePage.totalCount / managePage.pageSize)
        : 0;
    const rootCategories = activeCategories.filter((c) => !c.parentCategoryId);

    const handleMoveOrder = (category: Category, delta: -1 | 1) => {
        const nextOrder = Math.max(0, (category.displayOrder ?? 0) + delta);
        reorderMutation.mutate([
            { categoryId: category.id, displayOrder: nextOrder },
        ]);
    };

    return (
        <div className="container mx-auto max-w-6xl py-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                        <FolderTree className="h-6 w-6 text-cyan-600" />
                        Category Management
                    </h1>
                    <p className="text-sm text-slate-500 mt-1">
                        Organize root &amp; sub-categories, curate display order, and safely reassign quizzes before deleting.
                    </p>
                </div>

                <Button
                    type="button"
                    className="bg-cyan-600 hover:bg-cyan-700 text-white"
                    onClick={() => {
                        setEditingCategory(null);
                        setFormOpen(true);
                    }}
                >
                    <Plus className="h-4 w-4 mr-1.5" />
                    New Category
                </Button>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-white p-4 rounded-lg border">
                <div className="relative flex-1 max-w-sm">
                    <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <Input
                        value={search}
                        onChange={(e) => {
                            setSearch(e.target.value);
                            setPage(1);
                        }}
                        placeholder="Search categories..."
                        className="pl-9"
                    />
                </div>

                <Select
                    value={activeFilter}
                    onValueChange={(value) => {
                        setActiveFilter(value as "all" | "active" | "inactive");
                        setPage(1);
                    }}
                >
                    <SelectTrigger className="w-40">
                        <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All statuses</SelectItem>
                        <SelectItem value="active">Active only</SelectItem>
                        <SelectItem value="inactive">Inactive only</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            <CategoryAdminTable
                categories={items}
                isLoading={isLoading}
                onEdit={(cat) => {
                    setEditingCategory(cat);
                    setFormOpen(true);
                }}
                onDelete={(cat) => setDeletingCategory(cat)}
                onToggleFeatured={(id) => toggleFeaturedMutation.mutate(id)}
                onToggleActive={(id) => toggleActiveMutation.mutate(id)}
                onMoveOrder={handleMoveOrder}
            />

            {totalPages > 1 && (
                <Pagination
                    currentPage={managePage?.page ?? 1}
                    totalPages={totalPages}
                    onPageChange={setPage}
                />
            )}

            <CategoryFormDialog
                open={formOpen}
                onOpenChange={setFormOpen}
                editingCategory={editingCategory}
                rootCategories={rootCategories}
                isSaving={saveMutation.isPending}
                onSubmit={async (payload, id) => {
                    await saveMutation.mutateAsync({ payload, id });
                }}
            />

            <CategoryDeleteDialog
                category={deletingCategory}
                activeCategories={activeCategories}
                isDeleting={deleteMutation.isPending}
                onOpenChange={(open) => {
                    if (!open) {
                        setDeletingCategory(null);
                    }
                }}
                onConfirm={async (id, reassignToCategoryId) => {
                    await deleteMutation.mutateAsync({ id, reassignToCategoryId });
                }}
            />
        </div>
    );
};

export default CategoryManagementPage;
