using System.ComponentModel.DataAnnotations;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Contracts.Quizzes.Requests
{
    public sealed class SaveQuizDraftRequest
    {
        [Required]
        [MaxLength(Quiz.TitleMaxLength)]
        public string Title { get; set; } = string.Empty;
        public string? Description { get; set; } = string.Empty;

        [Range(1, int.MaxValue)]
        public int CategoryId { get; set; }
        public string? ThumbnailUrl { get; set; } = string.Empty;
        public int? TimeMinutes { get; set; } = 0;

        [Required]
        public string Difficulty { get; set; } = "Beginner";

        [Range(Quiz.MinPassingScore, Quiz.MaxPassingScore)]
        public int PassingScore { get; set; }
        public bool IsPublic { get; set; }
        public List<string> Tags { get; set; } = [];
        public List<DraftQuestionRequest> Questions { get; set; } = [];

        public sealed class DraftQuestionRequest
        {
            [Range(1, int.MaxValue)]
            public int? Id { get; set; }
            public string? Text { get; set; } = string.Empty;
            public string QuestionType { get; set; } = "SingleChoice";

            [Range(1, int.MaxValue)]
            public int Points { get; set; } = 1;

            [Range(Question.MinTimeLimitSeconds, Question.MaxTimeLimitSeconds)]
            public int? TimeLimitSeconds { get; set; }
            public string? ImageUrl { get; set; } = string.Empty;
            public string? Explanation { get; set; } = string.Empty;
            public List<DraftAnswerRequest> Answers { get; set; } = [];
        }

        public sealed class DraftAnswerRequest
        {
            [Range(1, int.MaxValue)]
            public int? Id { get; set; }
            public string? Text { get; set; } = string.Empty;
            public bool IsCorrect { get; set; }
            public string? Explanation { get; set; } = string.Empty;
        }
    }
}
