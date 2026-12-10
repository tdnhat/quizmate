import { Category } from "@/types/category";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil, Star, Trash2 } from "lucide-react";

interface CategoryAdminTableProps {
    categories: Category[];
    isLoading: boolean;
    onEdit: (category: Category) => void;
    onDelete: (category: Category) => void;
    onToggleFeatured: (id: number) => void;
    onToggleActive: (id: number) => void;
    onMoveOrder: (category: Category, delta: -1 | 1) => void;
}

export const CategoryAdminTable = ({
    categories,
    isLoading,
    onEdit,
    onDelete,
    onToggleFeatured,
    onToggleActive,
    onMoveOrder,
}: CategoryAdminTableProps) => {
    if (isLoading) {
        return (
            <div className="rounded-lg border bg-white p-8 text-center text-sm text-slate-500">
                Loading categories...
            </div>
        );
    }

    if (categories.length === 0) {
        return (
            <div className="rounded-lg border bg-white p-8 text-center text-sm text-slate-500">
                No categories matched your filters.
            </div>
        );
    }

    return (
        <div className="rounded-lg border bg-white overflow-hidden">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead className="w-24">Order</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Parent</TableHead>
                        <TableHead className="text-center">Quizzes (Public / Total)</TableHead>
                        <TableHead className="text-center">Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {categories.map((category) => (
                        <TableRow key={category.id}>
                            <TableCell>
                                <div className="flex items-center gap-1">
                                    <span className="w-6 text-xs font-mono text-slate-600">
                                        {category.displayOrder}
                                    </span>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="h-7 w-7"
                                        onClick={() => onMoveOrder(category, -1)}
                                        disabled={category.displayOrder === 0}
                                        title="Decrease display order"
                                    >
                                        <ArrowUp className="h-3.5 w-3.5" />
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="h-7 w-7"
                                        onClick={() => onMoveOrder(category, 1)}
                                        title="Increase display order"
                                    >
                                        <ArrowDown className="h-3.5 w-3.5" />
                                    </Button>
                                </div>
                            </TableCell>
                            <TableCell>
                                <div className="flex flex-col">
                                    <div className="flex items-center gap-2">
                                        {category.parentCategoryId && (
                                            <span className="text-slate-400 text-xs">↳</span>
                                        )}
                                        <span className="font-medium text-slate-900">
                                            {category.name}
                                        </span>
                                        <Badge variant="outline" className="text-[11px] capitalize">
                                            {category.colorPreset}
                                        </Badge>
                                    </div>
                                    <span className="text-xs text-slate-500">
                                        /{category.slug}
                                    </span>
                                </div>
                            </TableCell>
                            <TableCell className="text-sm text-slate-600">
                                {category.parentCategoryName ?? "—"}
                            </TableCell>
                            <TableCell className="text-center text-sm">
                                <span className="font-medium text-slate-900">
                                    {category.quizCount}
                                </span>
                                <span className="text-slate-400"> / {category.totalQuizCount}</span>
                            </TableCell>
                            <TableCell className="text-center">
                                <div className="flex items-center justify-center gap-1.5">
                                    <Badge
                                        variant={category.isActive ? "default" : "secondary"}
                                        className={
                                            category.isActive
                                                ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-100"
                                                : "bg-slate-100 text-slate-600"
                                        }
                                    >
                                        {category.isActive ? "Active" : "Inactive"}
                                    </Badge>
                                    {category.isFeatured && (
                                        <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100">
                                            Featured
                                        </Badge>
                                    )}
                                </div>
                            </TableCell>
                            <TableCell className="text-right">
                                <div className="flex items-center justify-end gap-1">
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => onToggleFeatured(category.id)}
                                        title={
                                            category.isFeatured
                                                ? "Remove from featured"
                                                : "Mark as featured"
                                        }
                                    >
                                        <Star
                                            className={`h-4 w-4 ${
                                                category.isFeatured
                                                    ? "fill-amber-400 text-amber-500"
                                                    : "text-slate-400"
                                            }`}
                                        />
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => onToggleActive(category.id)}
                                        title={
                                            category.isActive
                                                ? "Deactivate category"
                                                : "Activate category"
                                        }
                                    >
                                        {category.isActive ? (
                                            <Eye className="h-4 w-4 text-emerald-600" />
                                        ) : (
                                            <EyeOff className="h-4 w-4 text-slate-400" />
                                        )}
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => onEdit(category)}
                                        title="Edit category"
                                    >
                                        <Pencil className="h-4 w-4 text-slate-600" />
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => onDelete(category)}
                                        title="Delete category"
                                    >
                                        <Trash2 className="h-4 w-4 text-red-500" />
                                    </Button>
                                </div>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
};
