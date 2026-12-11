namespace QuizMate.Contracts.Common
{
    public sealed record PagingResult<T>(List<T> Items, int TotalCount, int Page, int PageSize);
}
