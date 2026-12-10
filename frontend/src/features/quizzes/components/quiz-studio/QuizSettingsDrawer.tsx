import { ChangeEvent, useState } from "react";
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from "@/components/ui/sheet";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { ImagePlus, X } from "lucide-react";
import { useCategories } from "@/features/categories/hooks/useCategories";
import { DifficultyLevel } from "@/types/quiz";
import { StudioMetadata } from "./useQuizStudio";

interface QuizSettingsDrawerProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    metadata: StudioMetadata;
    isUploadingThumbnail: boolean;
    onUpdateMetadata: (patch: Partial<StudioMetadata>) => void;
    onUploadThumbnail: (file: File) => Promise<void>;
}

export const QuizSettingsDrawer = ({
    open,
    onOpenChange,
    metadata,
    isUploadingThumbnail,
    onUpdateMetadata,
    onUploadThumbnail,
}: QuizSettingsDrawerProps) => {
    const { categories } = useCategories();
    const [tagInput, setTagInput] = useState("");

    const handleAddTag = () => {
        const trimmed = tagInput.trim().toLowerCase();
        if (!trimmed || metadata.tags.includes(trimmed)) {
            setTagInput("");
            return;
        }
        onUpdateMetadata({ tags: [...metadata.tags, trimmed] });
        setTagInput("");
    };

    const handleThumbnailChange = async (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            await onUploadThumbnail(file);
            e.target.value = "";
        }
    };

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent className="sm:max-w-md overflow-y-auto">
                <SheetHeader>
                    <SheetTitle>Quiz Settings</SheetTitle>
                    <SheetDescription>
                        Configure category, visibility, grading rules, and tags.
                    </SheetDescription>
                </SheetHeader>

                <div className="space-y-5 px-4 pb-6">
                    <div className="space-y-1.5">
                        <Label>Category *</Label>
                        <Select
                            value={
                                metadata.categoryId > 0
                                    ? String(metadata.categoryId)
                                    : ""
                            }
                            onValueChange={(val) =>
                                onUpdateMetadata({ categoryId: Number(val) })
                            }
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Select a category" />
                            </SelectTrigger>
                            <SelectContent>
                                {categories.map((cat) => (
                                    <SelectItem key={cat.id} value={String(cat.id)}>
                                        {cat.parentCategoryName
                                            ? `${cat.parentCategoryName} / ${cat.name}`
                                            : cat.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-1.5">
                        <Label>Description</Label>
                        <Textarea
                            value={metadata.description}
                            onChange={(e) =>
                                onUpdateMetadata({ description: e.target.value })
                            }
                            rows={3}
                            placeholder="What will learners practice in this quiz?"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <Label>Difficulty</Label>
                            <Select
                                value={metadata.difficulty}
                                onValueChange={(val) =>
                                    onUpdateMetadata({
                                        difficulty: val as DifficultyLevel,
                                    })
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Beginner">Beginner</SelectItem>
                                    <SelectItem value="Intermediate">
                                        Intermediate
                                    </SelectItem>
                                    <SelectItem value="Advanced">Advanced</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-1.5">
                            <Label>Visibility</Label>
                            <Select
                                value={metadata.isPublic ? "public" : "private"}
                                onValueChange={(val) =>
                                    onUpdateMetadata({
                                        isPublic: val === "public",
                                    })
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="public">
                                        Public (Discoverable)
                                    </SelectItem>
                                    <SelectItem value="private">
                                        Private (Only me)
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <Label>Total Time (minutes)</Label>
                            <Input
                                type="number"
                                min={0}
                                value={metadata.timeMinutes}
                                onChange={(e) =>
                                    onUpdateMetadata({
                                        timeMinutes: Math.max(
                                            0,
                                            Number(e.target.value) || 0
                                        ),
                                    })
                                }
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label>Passing Score (%)</Label>
                            <Input
                                type="number"
                                min={0}
                                max={100}
                                value={metadata.passingScore}
                                onChange={(e) =>
                                    onUpdateMetadata({
                                        passingScore: Math.min(
                                            100,
                                            Math.max(0, Number(e.target.value) || 0)
                                        ),
                                    })
                                }
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label>Cover Image</Label>
                        <div className="flex items-center gap-3">
                            <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-dashed text-xs text-slate-600 hover:bg-slate-50 cursor-pointer">
                                <ImagePlus className="h-4 w-4 text-cyan-600" />
                                <span>
                                    {isUploadingThumbnail
                                        ? "Uploading..."
                                        : "Upload Cover"}
                                </span>
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleThumbnailChange}
                                    disabled={isUploadingThumbnail}
                                    className="hidden"
                                />
                            </label>
                            {metadata.thumbnailUrl && (
                                <img
                                    src={metadata.thumbnailUrl}
                                    alt="Cover thumbnail"
                                    className="h-14 w-24 rounded object-cover border"
                                />
                            )}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label>Tags</Label>
                        <div className="flex gap-2">
                            <Input
                                value={tagInput}
                                onChange={(e) => setTagInput(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                        e.preventDefault();
                                        handleAddTag();
                                    }
                                }}
                                placeholder="Add a tag and press Enter"
                            />
                            <Button
                                type="button"
                                variant="outline"
                                onClick={handleAddTag}
                            >
                                Add
                            </Button>
                        </div>
                        {metadata.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                                {metadata.tags.map((tag) => (
                                    <Badge
                                        key={tag}
                                        variant="secondary"
                                        className="flex items-center gap-1"
                                    >
                                        #{tag}
                                        <button
                                            type="button"
                                            onClick={() =>
                                                onUpdateMetadata({
                                                    tags: metadata.tags.filter(
                                                        (t) => t !== tag
                                                    ),
                                                })
                                            }
                                            className="hover:text-red-500"
                                        >
                                            <X className="h-3 w-3" />
                                        </button>
                                    </Badge>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </SheetContent>
        </Sheet>
    );
};
