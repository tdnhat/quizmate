using System.ComponentModel.DataAnnotations;
using QuizMate.Contracts.Common.Validation;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Contracts.Quizzes.Requests
{
    public sealed class SaveQuizDraftRequest : IQuizContentRequest
    {
        public uint? ExpectedDraftVersion { get; set; }

        [Required]
        [MaxLength(Quiz.TitleMaxLength)]
        public string Title { get; set; } = string.Empty;
        public string? Description { get; set; } = string.Empty;

        [EnumDataType(typeof(EducationStage))]
        public EducationStage EducationStage { get; set; } = EducationStage.UpperSecondary;

        [Range(1, int.MaxValue)]
        public int? CurriculumId { get; set; }

        [Range(1, int.MaxValue)]
        public int? GradeId { get; set; }

        [Range(1, int.MaxValue)]
        public int SubjectId { get; set; }

        [Range(1, int.MaxValue)]
        public int? PrimaryTopicId { get; set; }

        public string? ThumbnailUrl { get; set; } = string.Empty;
        public int? TimeMinutes { get; set; } = 0;

        [Required]
        [EnumValue(typeof(QuizDifficulty), "A quiz difficulty")]
        public string Difficulty { get; set; } = "Beginner";

        [Range(Quiz.MinPassingScore, Quiz.MaxPassingScore)]
        public int PassingScore { get; set; }
        public QuizMate.Domain.Quizzes.Entities.ExamSettings? ExamSettings { get; set; }
        public bool IsPublic { get; set; }
        public List<string> Tags { get; set; } = [];
        public List<DraftQuestionRequest> Questions { get; set; } = [];

        IEnumerable<IQuestionContentRequest> IQuizContentRequest.QuestionContents => Questions;

        public sealed class DraftQuestionRequest : IQuestionContentRequest
        {
            [Range(1, int.MaxValue)]
            public int? Id { get; set; }
            public string? Text { get; set; } = string.Empty;

            [EnumValue(typeof(QuestionType), "A question type")]
            public string QuestionType { get; set; } = "SingleChoice";

            [Range(1, int.MaxValue)]
            public int? TopicId { get; set; }

            [EnumValue(typeof(CognitiveLevel), "A cognitive level")]
            public string CognitiveLevel { get; set; } = "Understand";

            [EnumValue(typeof(ContentFormat), "A content format")]
            public string ContentFormat { get; set; } = "MarkdownLatex";

            [Range(1, int.MaxValue)]
            public int Points { get; set; } = 1;

            [Range(Question.MinTimeLimitSeconds, Question.MaxTimeLimitSeconds)]
            public int? TimeLimitSeconds { get; set; }
            public string? ImageUrl { get; set; } = string.Empty;

            [MaxLength(Question.AudioUrlMaxLength)]
            public string? AudioUrl { get; set; }
            public string? Explanation { get; set; } = string.Empty;
            public string? GradingConfig { get; set; }
            public string? OutlineTitle { get; set; }
            public string? SectionName { get; set; }
            public List<DraftAnswerRequest> Answers { get; set; } = [];

            IEnumerable<IAnswerContentRequest> IQuestionContentRequest.AnswerContents => Answers;
        }

        public sealed class DraftAnswerRequest : IAnswerContentRequest
        {
            [Range(1, int.MaxValue)]
            public int? Id { get; set; }
            public string? Text { get; set; } = string.Empty;

            [MaxLength(Answer.MatchTextMaxLength)]
            public string? MatchText { get; set; }
            public int? OrderIndex { get; set; }
            public bool IsCorrect { get; set; }
            public string? Explanation { get; set; } = string.Empty;
        }
    }
}
