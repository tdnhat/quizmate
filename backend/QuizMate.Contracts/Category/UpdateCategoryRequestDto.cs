namespace QuizMate.Contracts.Category
{
    public class UpdateCategoryRequestDto
    {
        public string Name { get; set; } = null!;
        public string ColorPreset { get; set; } = null!;
        public string Image { get; set; } = null!;
        public string Description { get; set; } = null!;
    }
}