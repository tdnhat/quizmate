using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.QuestionBank.Requests;
using QuizMate.Contracts.QuestionBank.Responses;

namespace QuizMate.Application.QuestionBank.Queries.QuestionBank
{
    public record GetQuestionBankItemsQuery(ListQuestionBankRequest Request) : IQuery<PagingResult<QuestionBankItemResponse>>;

    internal sealed class GetQuestionBankItemsQueryHandler
        : IQueryHandler<GetQuestionBankItemsQuery, PagingResult<QuestionBankItemResponse>>
    {
        private readonly IQuestionBankQueryService _questionBankQueryService;

        public GetQuestionBankItemsQueryHandler(IQuestionBankQueryService questionBankQueryService)
        {
            _questionBankQueryService = questionBankQueryService;
        }

        public Task<PagingResult<QuestionBankItemResponse>> HandleAsync(GetQuestionBankItemsQuery query, CancellationToken cancellationToken) =>
            _questionBankQueryService.ListAsync(query.Request, cancellationToken);
    }

    public record GetQuestionBankItemByIdQuery(int Id) : IQuery<QuestionBankItemResponse>;

    internal sealed class GetQuestionBankItemByIdQueryHandler
        : IQueryHandler<GetQuestionBankItemByIdQuery, QuestionBankItemResponse>
    {
        private readonly IQuestionBankQueryService _questionBankQueryService;

        public GetQuestionBankItemByIdQueryHandler(IQuestionBankQueryService questionBankQueryService)
        {
            _questionBankQueryService = questionBankQueryService;
        }

        public Task<QuestionBankItemResponse> HandleAsync(GetQuestionBankItemByIdQuery query, CancellationToken cancellationToken) =>
            _questionBankQueryService.GetByIdAsync(query.Id, cancellationToken);
    }

    public record GetMatrixAvailabilityQuery(MatrixAvailabilityRequest Request) : IQuery<MatrixAvailabilityResponse>;

    internal sealed class GetMatrixAvailabilityQueryHandler
        : IQueryHandler<GetMatrixAvailabilityQuery, MatrixAvailabilityResponse>
    {
        private readonly IQuestionBankQueryService _questionBankQueryService;

        public GetMatrixAvailabilityQueryHandler(IQuestionBankQueryService questionBankQueryService)
        {
            _questionBankQueryService = questionBankQueryService;
        }

        public Task<MatrixAvailabilityResponse> HandleAsync(GetMatrixAvailabilityQuery query, CancellationToken cancellationToken) =>
            _questionBankQueryService.GetMatrixAvailabilityAsync(query.Request, cancellationToken);
    }
}
