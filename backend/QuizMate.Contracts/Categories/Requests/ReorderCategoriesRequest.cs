using System.ComponentModel.DataAnnotations;

namespace QuizMate.Contracts.Categories.Requests
{
    public sealed class ReorderCategoriesRequest
    {
        [Required]
        public List<CategoryOrderItem> Items { get; set; } = [];

        public sealed class CategoryOrderItem
        {
            [Range(1, int.MaxValue)]
            public int CategoryId { get; set; }

            [Range(0, int.MaxValue)]
            public int DisplayOrder { get; set; }
        }
    }
}
