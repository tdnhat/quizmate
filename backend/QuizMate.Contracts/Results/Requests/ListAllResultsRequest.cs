using System.ComponentModel.DataAnnotations;
using QuizMate.Contracts.Common;
using QuizMate.Domain.Enums;

namespace QuizMate.Contracts.Results.Requests
{
    public sealed class ListAllResultsRequest : PagingRequest
    {
        public string? Search { get; set; }

        public bool? IsPassed { get; set; }

        [EnumDataType(typeof(ResultSource))]
        public ResultSource? Source { get; set; }

        [RegularExpression("^(attemptedAt|score)$")]
        public string SortBy { get; set; } = "attemptedAt";
        public bool IsDescending { get; set; } = true;
    }
}
