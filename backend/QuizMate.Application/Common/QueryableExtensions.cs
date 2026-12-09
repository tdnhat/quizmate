using Microsoft.EntityFrameworkCore;
using QuizMate.Contracts.Common;

namespace QuizMate.Application.Common
{
    public static class QueryableExtensions
    {
        /// <summary>End the sort order with a unique key before projecting to keep pages stable.</summary>
        public static async Task<PagingResult<T>> ToPagingResultAsync<T>(
            this IQueryable<T> query, PagingRequest request, CancellationToken cancellationToken)
        {
            var totalCount = await query.CountAsync(cancellationToken);
            var offset = (request.Page - 1L) * request.PageSize;
            if (offset >= totalCount)
            {
                return new PagingResult<T>([], totalCount, request.Page, request.PageSize);
            }

            var items = await query
                .Skip((int)offset)
                .Take(request.PageSize)
                .ToListAsync(cancellationToken);
            return new PagingResult<T>(items, totalCount, request.Page, request.PageSize);
        }
    }
}
