using System.ComponentModel.DataAnnotations;
using QuizMate.Contracts.Common.Validation;
using QuizMate.Contracts.Common;
using QuizMate.Domain.Enums;
using QuizMate.Domain.QuestionBank.Entities;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Contracts.QuestionBank.Requests
{
    public sealed class QuestionBankAnswerRequest
    {
        [Required]
        public string Text { get; set; } = string.Empty;

        [MaxLength(Answer.MatchTextMaxLength)]
        public string? MatchText { get; set; }

        public int? OrderIndex { get; set; }

        public bool IsCorrect { get; set; }

        public string? Explanation { get; set; }
    }

    public sealed class CreateQuestionBankItemRequest
    {
        [Range(1, int.MaxValue)]
        public int SubjectId { get; set; }

        [Range(1, int.MaxValue)]
        public int? TopicId { get; set; }

        public bool IsPublic { get; set; }

        [EnumDataType(typeof(QuestionType))]
        public QuestionType QuestionType { get; set; } = QuestionType.SingleChoice;

        [EnumDataType(typeof(CognitiveLevel))]
        public CognitiveLevel CognitiveLevel { get; set; } = CognitiveLevel.Understand;

        [EnumDataType(typeof(ContentFormat))]
        public ContentFormat ContentFormat { get; set; } = ContentFormat.MarkdownLatex;

        [Required]
        public string Text { get; set; } = string.Empty;

        [Range(1, int.MaxValue)]
        public int Points { get; set; } = 1;

        [Range(Question.MinTimeLimitSeconds, Question.MaxTimeLimitSeconds)]
        public int? TimeLimitSeconds { get; set; }

        [MaxLength(QuestionBankItem.ImageUrlMaxLength)]
        public string? ImageUrl { get; set; }

        [MaxLength(QuestionBankItem.AudioUrlMaxLength)]
        public string? AudioUrl { get; set; }

        public string? Explanation { get; set; }

        public string? GradingConfig { get; set; }

        public List<string> Tags { get; set; } = [];

        [MinLength(1)]
        public List<QuestionBankAnswerRequest> Answers { get; set; } = [];
    }

    public sealed class UpdateQuestionBankItemRequest
    {
        [Range(1, int.MaxValue)]
        public int SubjectId { get; set; }

        [Range(1, int.MaxValue)]
        public int? TopicId { get; set; }

        public bool IsPublic { get; set; }

        [EnumDataType(typeof(QuestionType))]
        public QuestionType QuestionType { get; set; } = QuestionType.SingleChoice;

        [EnumDataType(typeof(CognitiveLevel))]
        public CognitiveLevel CognitiveLevel { get; set; } = CognitiveLevel.Understand;

        [EnumDataType(typeof(ContentFormat))]
        public ContentFormat ContentFormat { get; set; } = ContentFormat.MarkdownLatex;

        [Required]
        public string Text { get; set; } = string.Empty;

        [Range(1, int.MaxValue)]
        public int Points { get; set; } = 1;

        [Range(Question.MinTimeLimitSeconds, Question.MaxTimeLimitSeconds)]
        public int? TimeLimitSeconds { get; set; }

        [MaxLength(QuestionBankItem.ImageUrlMaxLength)]
        public string? ImageUrl { get; set; }

        [MaxLength(QuestionBankItem.AudioUrlMaxLength)]
        public string? AudioUrl { get; set; }

        public string? Explanation { get; set; }

        public string? GradingConfig { get; set; }

        public List<string> Tags { get; set; } = [];

        [MinLength(1)]
        public List<QuestionBankAnswerRequest> Answers { get; set; } = [];

        public uint? ExpectedVersion { get; set; }
    }

    public sealed class ListQuestionBankRequest : PagingRequest
    {
        public string Scope { get; set; } = "mine";
        public int? SubjectId { get; set; }
        public int? TopicId { get; set; }
        public CognitiveLevel? CognitiveLevel { get; set; }
        public QuestionType? QuestionType { get; set; }
        public string? Tag { get; set; }
        public string? Search { get; set; }
    }

    public sealed class ImportFromBankRequest
    {
        [Required]
        [MinLength(1)]
        public List<int> QuestionBankItemIds { get; set; } = [];

        public uint? ExpectedDraftVersion { get; set; }
    }

    public sealed class GenerateQuizFromMatrixRequest
    {
        [Required]
        [MaxLength(Quiz.TitleMaxLength)]
        public string Title { get; set; } = string.Empty;

        public string? Description { get; set; }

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

        [EnumValue(typeof(QuizDifficulty), "A quiz difficulty")]
        public string Difficulty { get; set; } = "Intermediate";

        [Range(0, int.MaxValue)]
        public int? TimeMinutes { get; set; }

        [Range(Quiz.MinPassingScore, Quiz.MaxPassingScore)]
        public int PassingScore { get; set; } = 60;

        public bool IsPublic { get; set; }

        public string Scope { get; set; } = "all";

        [Required]
        [MinLength(1)]
        public List<ExamMatrixRuleRequest> Rules { get; set; } = [];
    }

    public sealed class ExamMatrixRuleRequest
    {
        [Range(1, int.MaxValue)]
        public int? TopicId { get; set; }

        [EnumDataType(typeof(CognitiveLevel))]
        public CognitiveLevel? CognitiveLevel { get; set; }

        [EnumDataType(typeof(QuestionType))]
        public QuestionType? QuestionType { get; set; }

        [Range(1, 100)]
        public int Count { get; set; } = 1;
    }
}
