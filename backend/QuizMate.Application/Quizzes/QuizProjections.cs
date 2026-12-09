using System.Linq.Expressions;
using QuizMate.Contracts.Account;
using QuizMate.Contracts.Answer;
using QuizMate.Contracts.Question;
using QuizMate.Contracts.Quiz;
using QuizMate.Domain.Entities;
using QuizMate.Domain.Repositories;

namespace QuizMate.Application.Quizzes
{
    /// <summary>EF-translatable projections to quiz responses.</summary>
    public static class QuizProjections
    {
        public static readonly Expression<Func<Quiz, QuizSummaryDto>> ToSummary = q => new QuizSummaryDto
        {
            Id = q.Id,
            Title = q.Title,
            Slug = q.Slug,
            Description = q.Description,
            CreatedAt = q.CreatedAt,
            Thumbnail = q.Thumbnail,
            TimeMinutes = q.TimeMinutes,
            QuestionCount = q.Questions.Count,
            Difficulty = q.Difficulty ?? "Beginner",
            PassingScore = q.PassingScore,
            IsPublic = q.IsPublic,
            Rating = q.Rating,
            Completions = q.Completions,
            CategoryName = q.Category != null ? q.Category.Name : "Unknown Category",
            AppUser = new UserDto
            {
                Id = q.AppUser.Id,
                Email = q.AppUser.Email!,
                UserName = q.AppUser.UserName!,
                DisplayName = q.AppUser.DisplayName,
                AvatarUrl = q.AppUser.AvatarUrl,
                PhoneNumber = q.AppUser.PhoneNumber!,
                Role = "",
                CreatedAt = q.AppUser.CreatedAt,
                Token = "",
            },
            Tags = q.Tags,
        };

        public static readonly Expression<Func<Quiz, TakeQuizResponse>> ToTakeQuiz = q => new TakeQuizResponse
        {
            Id = q.Id,
            Title = q.Title,
            Slug = q.Slug,
            Description = q.Description,
            CreatedAt = q.CreatedAt,
            Thumbnail = q.Thumbnail,
            TimeMinutes = q.TimeMinutes,
            QuestionCount = q.Questions.Count,
            Difficulty = q.Difficulty ?? "Beginner",
            PassingScore = q.PassingScore,
            IsPublic = q.IsPublic,
            Rating = q.Rating,
            Completions = q.Completions,
            CategoryName = q.Category != null ? q.Category.Name : "Unknown Category",
            AppUser = new UserDto
            {
                Id = q.AppUser.Id,
                Email = q.AppUser.Email!,
                UserName = q.AppUser.UserName!,
                DisplayName = q.AppUser.DisplayName,
                AvatarUrl = q.AppUser.AvatarUrl,
                PhoneNumber = q.AppUser.PhoneNumber!,
                Role = "",
                CreatedAt = q.AppUser.CreatedAt,
                Token = "",
            },
            Tags = q.Tags,
            Questions = q.Questions.Select(question => new TakeQuizQuestionResponse(
                question.Id, question.Text, question.QuestionType, question.Points, question.ImageUrl,
                question.Answers.Select(answer => new TakeQuizAnswerResponse(answer.Id, answer.Text)).ToList()
            )).ToList(),
        };

        /// <summary>The quiz with its questions and answers.</summary>
        public static readonly Expression<Func<Quiz, QuizDto>> ToDto = q => new QuizDto
        {
            Id = q.Id,
            Title = q.Title,
            Slug = q.Slug,
            Description = q.Description,
            CreatedAt = q.CreatedAt,
            Thumbnail = q.Thumbnail,
            TimeMinutes = q.TimeMinutes,
            QuestionCount = q.Questions.Count,
            Difficulty = q.Difficulty ?? "Beginner",
            PassingScore = q.PassingScore,
            IsPublic = q.IsPublic,
            Rating = q.Rating,
            Completions = q.Completions,
            CategoryName = q.Category != null ? q.Category.Name : "Unknown Category",
            AppUser = new UserDto
            {
                Id = q.AppUser.Id,
                Email = q.AppUser.Email!,
                UserName = q.AppUser.UserName!,
                DisplayName = q.AppUser.DisplayName,
                AvatarUrl = q.AppUser.AvatarUrl,
                PhoneNumber = q.AppUser.PhoneNumber!,
                Role = "",
                CreatedAt = q.AppUser.CreatedAt,
                Token = "",
            },
            Tags = q.Tags,
            Questions = q.Questions.Select(question => new QuestionDto
            {
                Id = question.Id,
                Text = question.Text,
                QuestionType = question.QuestionType,
                Points = question.Points,
                ImageUrl = question.ImageUrl,
                Explanation = question.Explanation,
                Answers = question.Answers.Select(a => new AnswerDto
                {
                    Id = a.Id,
                    Text = a.Text,
                    IsCorrect = a.IsCorrect,
                    Explanation = a.Explanation ?? string.Empty,
                }).ToList(),
            }).ToList(),
        };

        public static QuizListFilter ToFilter(this QuizQueryObject query) => new(
            query.Search, query.CategorySlug, query.Duration, query.IsPublic, query.Difficulty,
            query.SortBy, query.IsDescending, query.Page, query.PageSize);
    }
}
