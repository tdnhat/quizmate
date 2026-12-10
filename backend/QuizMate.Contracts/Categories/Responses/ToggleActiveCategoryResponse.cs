namespace QuizMate.Contracts.Categories.Responses
{
    public sealed class ToggleActiveCategoryResponse
    {
        public int Id { get; set; }
        public bool IsActive { get; set; }
    }
}
