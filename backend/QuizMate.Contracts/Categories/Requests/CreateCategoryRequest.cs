namespace QuizMate.Contracts.Categories.Requests
{
    public sealed class CreateCategoryRequest
    {
        public string Name { get; set; } = null!;
        public string? Description { get; set; }
        public string? Image { get; set; }
        public string? ColorPreset { get; set; }
    }
}
