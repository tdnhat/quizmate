using QuizMate.Contracts.Question;
using QuizMate.Contracts.Account;

namespace QuizMate.Contracts.Quiz
{
    public class QuizDto
    {
        public int Id { get; set; }
        public string Title { get; set; } = string.Empty;
        public string Slug { get; set; } = string.Empty;

        public string? Description { get; set; }
        public DateTime CreatedAt { get; set; }
        public string? Thumbnail { get; set; }
        public int? TimeMinutes { get; set; }
        public int QuestionCount { get; set; }
        public string Difficulty { get; set; } = string.Empty;
        public int PassingScore { get; set; }
        public bool IsPublic { get; set; }

        public double Rating { get; set; }
        public int Completions { get; set; }

        public string CategoryName { get; set; } = string.Empty;
        public UserDto AppUser { get; set; } = null!;

        public List<string> Tags { get; set; } = new List<string>();

        public List<QuestionDto> Questions { get; set; } = new List<QuestionDto>();
    }
}