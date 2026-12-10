using QuizMate.Contracts.Common;

namespace QuizMate.Contracts.Categories.Requests
{
    public sealed class ListCategoriesRequest : PagingRequest
    {
        public string? Search { get; set; }

        public int? ParentCategoryId { get; set; }

        public bool? IsActive { get; set; }

        public bool? IsFeatured { get; set; }
    }
}
