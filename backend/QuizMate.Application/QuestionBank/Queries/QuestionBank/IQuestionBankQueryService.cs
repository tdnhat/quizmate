using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.QuestionBank.Requests;
using QuizMate.Contracts.QuestionBank.Responses;

namespace QuizMate.Application.QuestionBank.Queries.QuestionBank
{
    internal interface IQuestionBankQueryService : IFeatureService
    {
        Task<PagingResult<QuestionBankItemResponse>> ListAsync(ListQuestionBankRequest request, CancellationToken cancellationToken);

        Task<QuestionBankItemResponse> GetByIdAsync(int id, CancellationToken cancellationToken);

        Task<MatrixAvailabilityResponse> GetMatrixAvailabilityAsync(MatrixAvailabilityRequest request, CancellationToken cancellationToken);
    }
}
