using QuizMate.Contracts.Common;
using QuizMate.Domain.Enums;

namespace QuizMate.Contracts.Quizzes.Requests
{
    public class ListQuizzesRequest : PagingRequest
    {
        public string? Search { get; set; }
        public EducationStage? EducationStage { get; set; }
        public int? CurriculumId { get; set; }
        public int? GradeId { get; set; }
        public int? SubjectId { get; set; }
        public string? SubjectSlug { get; set; }
        public int? TopicId { get; set; }
        public int? Duration { get; set; }
        public bool PracticeOnly { get; set; }
        public bool? IsPublic { get; set; }
        public string? Difficulty { get; set; }
        public string? Status { get; set; }
        public string? Tag { get; set; }
        public bool IsDescending { get; set; }
        public string? SortBy { get; set; } = "createdAt";
    }
}
