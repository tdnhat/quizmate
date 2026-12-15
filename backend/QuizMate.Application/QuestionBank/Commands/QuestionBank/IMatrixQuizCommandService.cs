using QuizMate.Application.Abstractions;
using QuizMate.Contracts.QuestionBank.Requests;

namespace QuizMate.Application.QuestionBank.Commands.QuestionBank
{
    internal interface IMatrixQuizCommandService : IFeatureService
    {
        Task<int> GenerateQuizFromMatrixAsync(GenerateQuizFromMatrixRequest request, CancellationToken cancellationToken);
    }
}
