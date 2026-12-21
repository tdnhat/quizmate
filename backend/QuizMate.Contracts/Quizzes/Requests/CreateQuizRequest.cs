using System.ComponentModel.DataAnnotations;
using QuizMate.Contracts.Common.Validation;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Contracts.Quizzes.Requests
{
    public class CreateQuizRequest : IQuizContentRequest
    {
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
        public bool IsPublic { get; set; } = true;
        public bool PublishImmediately { get; set; } = true;
        public List<string> Tags { get; set; } = [];
        public List<CreateQuestionRequest> Questions { get; set; } = [];

        IEnumerable<IQuestionContentRequest> IQuizContentRequest.QuestionContents => Questions;
    }
}
