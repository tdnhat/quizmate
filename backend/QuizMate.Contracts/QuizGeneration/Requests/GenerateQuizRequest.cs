using System.ComponentModel.DataAnnotations;
using QuizMate.Domain.Enums;

namespace QuizMate.Contracts.QuizGeneration.Requests
{
    public class GenerateQuizRequest
    {
        [Required]
        [MinLength(3)]
        public string Title { get; set; } = string.Empty;

        [Required]
        public string Difficulty { get; set; } = "Intermediate";

        [Range(1, int.MaxValue)]
        public int? CurriculumId { get; set; }

        [Range(1, int.MaxValue)]
        public int? GradeId { get; set; }

        [EnumDataType(typeof(EducationStage))]
        public EducationStage EducationStage { get; set; } = EducationStage.UpperSecondary;

        [Range(1, int.MaxValue)]
        public int SubjectId { get; set; }

        [Range(1, int.MaxValue)]
        public int? TopicId { get; set; }

        [Range(1, 20)]
        public int NumQuestions { get; set; } = 5;

        public bool IncludeExplanations { get; set; } = true;
    }
}
