namespace QuizMate.Contracts.Category
{
    public class CreateCategoryRequestDto
    {
        public string Name { get; set; } = null!;
        public string? Description { get; set; }
        public string? Image { get; set; }
        public string? ColorPreset { get; set; }
    }
}