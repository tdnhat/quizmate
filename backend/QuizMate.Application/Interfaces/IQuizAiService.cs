using QuizMate.Contracts.QuizGeneration.Requests;
using QuizMate.Contracts.QuizGeneration.Responses;


namespace QuizMate.Application.Interfaces
{
    public sealed record QuizGenerationContext(
        int CurriculumId, string CurriculumName, int GradeId, string GradeName,
        string EducationStage, string SubjectName, string? TopicName);

    public interface IQuizAiService
    {
        Task<GeneratedQuizDraftResponse> GenerateQuizAsync(GenerateQuizRequest request, QuizGenerationContext context, CancellationToken cancellationToken = default);
    }
}
