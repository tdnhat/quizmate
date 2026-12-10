import { useEffect, useState } from "react";
import { Category, CategoryPayload } from "@/types/category";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

const COLOR_PRESETS = [
    "blue",
    "indigo",
    "teal",
    "green",
    "orange",
    "sky",
    "purple",
    "violet",
    "emerald",
    "red",
    "slate",
    "pink",
    "yellow",
    "lime",
];

interface CategoryFormDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    editingCategory: Category | null;
    rootCategories: Category[];
    isSaving: boolean;
    onSubmit: (payload: CategoryPayload, id?: number) => Promise<void>;
}

export const CategoryFormDialog = ({
    open,
    onOpenChange,
    editingCategory,
    rootCategories,
    isSaving,
    onSubmit,
}: CategoryFormDialogProps) => {
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [parentCategoryId, setParentCategoryId] = useState<string>("none");
    const [colorPreset, setColorPreset] = useState("blue");
    const [icon, setIcon] = useState("");
    const [image, setImage] = useState("");
    const [displayOrder, setDisplayOrder] = useState("0");

    useEffect(() => {
        if (!open) {
            return;
        }
        if (editingCategory) {
            setName(editingCategory.name);
            setDescription(editingCategory.description ?? "");
            setParentCategoryId(
                editingCategory.parentCategoryId
                    ? String(editingCategory.parentCategoryId)
                    : "none"
            );
            setColorPreset(editingCategory.colorPreset || "blue");
            setIcon(editingCategory.icon ?? "");
            setImage(editingCategory.image ?? "");
            setDisplayOrder(String(editingCategory.displayOrder ?? 0));
        } else {
            setName("");
            setDescription("");
            setParentCategoryId("none");
            setColorPreset("blue");
            setIcon("");
            setImage("");
            setDisplayOrder("0");
        }
    }, [open, editingCategory]);

    const availableParents = rootCategories.filter(
        (cat) => !editingCategory || cat.id !== editingCategory.id
    );

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!name.trim()) {
            return;
        }
        await onSubmit(
            {
                name: name.trim(),
                description: description.trim(),
                parentCategoryId:
                    parentCategoryId === "none" ? null : Number(parentCategoryId),
                colorPreset,
                icon: icon.trim() || null,
                image: image.trim(),
                displayOrder: Math.max(0, Number(displayOrder) || 0),
            },
            editingCategory?.id
        );
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>
                        {editingCategory ? "Edit Category" : "Create Category"}
                    </DialogTitle>
                    <DialogDescription>
                        Configure category hierarchy, display order, and theme color.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                        <Label htmlFor="cat-name">Name *</Label>
                        <Input
                            id="cat-name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="e.g. Web Development"
                            required
                            maxLength={100}
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <Label>Parent Category</Label>
                            <Select
                                value={parentCategoryId}
                                onValueChange={setParentCategoryId}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Root category" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="none">None (Root)</SelectItem>
                                    {availableParents.map((cat) => (
                                        <SelectItem key={cat.id} value={String(cat.id)}>
                                            {cat.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="cat-order">Display Order</Label>
                            <Input
                                id="cat-order"
                                type="number"
                                min={0}
                                value={displayOrder}
                                onChange={(e) => setDisplayOrder(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <Label>Color Preset</Label>
                        <div className="flex flex-wrap gap-2">
                            {COLOR_PRESETS.map((preset) => (
                                <button
                                    key={preset}
                                    type="button"
                                    onClick={() => setColorPreset(preset)}
                                    className={`px-2.5 py-1 rounded-full text-xs border capitalize cursor-pointer transition ${
                                        colorPreset === preset
                                            ? "border-cyan-600 bg-cyan-50 text-cyan-700 font-semibold"
                                            : "border-slate-200 text-slate-600 hover:border-slate-300"
                                    }`}
                                >
                                    {preset}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="cat-icon">Icon (optional)</Label>
                            <Input
                                id="cat-icon"
                                value={icon}
                                onChange={(e) => setIcon(e.target.value)}
                                placeholder="e.g. code, book, atom"
                                maxLength={100}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="cat-image">Image URL (optional)</Label>
                            <Input
                                id="cat-image"
                                value={image}
                                onChange={(e) => setImage(e.target.value)}
                                placeholder="https://..."
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="cat-desc">Description</Label>
                        <Textarea
                            id="cat-desc"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            rows={3}
                            maxLength={1000}
                            placeholder="Describe what quizzes belong in this category..."
                        />
                    </div>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                            disabled={isSaving}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            className="bg-cyan-600 hover:bg-cyan-700 text-white"
                            disabled={isSaving || !name.trim()}
                        >
                            {isSaving ? "Saving..." : editingCategory ? "Update" : "Create"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
};
