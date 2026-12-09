using System.ComponentModel.DataAnnotations;

namespace QuizMate.Contracts.Common
{
    /// <summary>A page of a list, bound from the query string. Derive from it to add a list's filters.</summary>
    public class PagingRequest
    {
        public const int MaxPageSize = 100;

        [Range(1, int.MaxValue)]
        public int Page { get; set; } = 1;

        [Range(1, MaxPageSize)]
        public int PageSize { get; set; } = 10;
    }
}
