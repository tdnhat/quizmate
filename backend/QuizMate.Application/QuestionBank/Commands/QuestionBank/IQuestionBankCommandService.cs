using QuizMate.Application.Abstractions;
using QuizMate.Contracts.QuestionBank.Requests;
using QuizMate.Contracts.Quizzes.Responses;

namespace QuizMate.Application.QuestionBank.Commands.QuestionBank
{
    internal interface IQuestionBankCommandService : IFeatureService
    {
        Task<int> CreateAsync(CreateQuestionBankItemRequest request, CancellationToken cancellationToken);

        Task<int> UpdateAsync(int id, UpdateQuestionBankItemRequest request, CancellationToken cancellationToken);

        Task DeleteAsync(int id, CancellationToken cancellationToken);

        Task<SaveQuizDraftResponse> ImportIntoQuizDraftAsync(int quizId, ImportFromBankRequest request, CancellationToken cancellationToken);

        Task<int> GenerateQuizFromMatrixAsync(GenerateQuizFromMatrixRequest request, CancellationToken cancellationToken);
    }
}
