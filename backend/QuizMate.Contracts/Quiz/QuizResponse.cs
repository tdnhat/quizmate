using System.Linq.Expressions;
using QuizMate.Contracts.Account;
using QuizMate.Contracts.Answer;
using QuizMate.Contracts.Question;
using QuizEntity = QuizMate.Domain.Quizzes.Entities.Quiz;

namespace QuizMate.Contracts.Quiz
{
    public class QuizResponse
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
        public UserResponse AppUser { get; set; } = null!;

        public List<string> Tags { get; set; } = new List<string>();

        public List<QuestionDto> Questions { get; set; } = new List<QuestionDto>();

        private static readonly Expression<Func<QuizEntity, QuizResponse>> Selection = quiz => new QuizResponse
        {
            Id = quiz.Id,
            Title = quiz.Title,
            Slug = quiz.Slug,
            Description = quiz.Description,
            CreatedAt = quiz.CreatedAt,
            Thumbnail = quiz.Thumbnail,
            TimeMinutes = quiz.TimeMinutes,
            QuestionCount = quiz.Questions.Count,
            Difficulty = quiz.Difficulty ?? "Beginner",
            PassingScore = quiz.PassingScore,
            IsPublic = quiz.IsPublic,
            Rating = quiz.Rating,
            Completions = quiz.Completions,
            CategoryName = quiz.Category != null ? quiz.Category.Name : "Unknown Category",
            AppUser = new UserResponse
            {
                Id = quiz.AppUser.Id,
                Email = quiz.AppUser.Email,
                UserName = quiz.AppUser.UserName,
                DisplayName = quiz.AppUser.DisplayName,
                AvatarUrl = quiz.AppUser.AvatarUrl,
                PhoneNumber = quiz.AppUser.PhoneNumber,
                Role = "",
                CreatedAt = quiz.AppUser.CreatedAt,
                Token = "",
            },
            Tags = quiz.Tags,
            Questions = quiz.Questions.Select(question => new QuestionDto
            {
                Id = question.Id,
                Text = question.Text,
                QuestionType = question.QuestionType,
                Points = question.Points,
                ImageUrl = question.ImageUrl,
                Explanation = question.Explanation,
                Answers = question.Answers.Select(answer => new AnswerDto
                {
                    Id = answer.Id,
                    Text = answer.Text,
                    IsCorrect = answer.IsCorrect,
                    Explanation = answer.Explanation ?? string.Empty,
                }).ToList(),
            }).ToList(),
        };

        public static Expression<Func<QuizEntity, QuizResponse>> GetSelection() => Selection;
    }
}
