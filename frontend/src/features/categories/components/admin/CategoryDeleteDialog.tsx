import { useEffect, useState } from "react";
import { Category } from "@/types/category";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { AlertTriangle } from "lucide-react";

interface CategoryDeleteDialogProps {
    category: Category | null;
    activeCategories: Category[];
    isDeleting: boolean;
    onOpenChange: (open: boolean) => void;
    onConfirm: (id: number, reassignToCategoryId?: number) => Promise<void>;
}

export const CategoryDeleteDialog = ({
    category,
    activeCategories,
    isDeleting,
    onOpenChange,
    onConfirm,
}: CategoryDeleteDialogProps) => {
    const [targetId, setTargetId] = useState<string>("");

    useEffect(() => {
        setTargetId("");
    }, [category]);

    if (!category) {
        return null;
    }

    const needsReassign = category.totalQuizCount > 0;
    const targetOptions = activeCategories.filter(
        (c) => c.id !== category.id && c.isActive
    );

    const handleConfirm = async () => {
        await onConfirm(
            category.id,
            needsReassign && targetId ? Number(targetId) : undefined
        );
    };

    return (
        <Dialog open={!!category} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Delete Category</DialogTitle>
                    <DialogDescription>
                        Are you sure you want to delete{" "}
                        <span className="font-semibold text-slate-900">
                            {category.name}
                        </span>
                        ?
                    </DialogDescription>
                </DialogHeader>

                {needsReassign && (
                    <div className="space-y-3 rounded-md border border-amber-200 bg-amber-50 p-3">
                        <div className="flex items-start gap-2 text-sm text-amber-800">
                            <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                            <span>
                                This category is used by{" "}
                                <strong>{category.totalQuizCount}</strong>{" "}
                                {category.totalQuizCount === 1 ? "quiz" : "quizzes"}, including drafts.
                                Choose an active category before deleting.
                            </span>
                        </div>
                        <div className="space-y-1.5">
                            <Label>Reassign quizzes to *</Label>
                            <Select value={targetId} onValueChange={setTargetId}>
                                <SelectTrigger className="bg-white">
                                    <SelectValue placeholder="Select target category" />
                                </SelectTrigger>
                                <SelectContent>
                                    {targetOptions.map((option) => (
                                        <SelectItem
                                            key={option.id}
                                            value={String(option.id)}
                                        >
                                            {option.parentCategoryName
                                                ? `${option.parentCategoryName} / ${option.name}`
                                                : option.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                )}

                <DialogFooter>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                        disabled={isDeleting}
                    >
                        Cancel
                    </Button>
                    <Button
                        type="button"
                        variant="destructive"
                        onClick={handleConfirm}
                        disabled={isDeleting || (needsReassign && !targetId)}
                    >
                        {isDeleting ? "Deleting..." : "Delete Category"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
