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
        private readonly IQuestionBankQueryService _service;

        public GetQuestionBankItemsQueryHandler(IQuestionBankQueryService service)
        {
            _service = service;
        }

        public Task<PagingResult<QuestionBankItemResponse>> HandleAsync(GetQuestionBankItemsQuery query, CancellationToken cancellationToken) =>
            _service.ListAsync(query.Request, cancellationToken);
    }

    public record GetQuestionBankItemByIdQuery(int Id) : IQuery<QuestionBankItemResponse>;

    internal sealed class GetQuestionBankItemByIdQueryHandler
        : IQueryHandler<GetQuestionBankItemByIdQuery, QuestionBankItemResponse>
    {
        private readonly IQuestionBankQueryService _service;

        public GetQuestionBankItemByIdQueryHandler(IQuestionBankQueryService service)
        {
            _service = service;
        }

        public Task<QuestionBankItemResponse> HandleAsync(GetQuestionBankItemByIdQuery query, CancellationToken cancellationToken) =>
            _service.GetByIdAsync(query.Id, cancellationToken);
    }
}
