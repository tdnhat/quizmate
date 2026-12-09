namespace QuizMate.Contracts.Categories.Requests
{
    public sealed class UpdateCategoryRequest
    {
        public string Name { get; set; } = null!;
        public string ColorPreset { get; set; } = null!;
        public string Image { get; set; } = null!;
        public string Description { get; set; } = null!;
    }
}
