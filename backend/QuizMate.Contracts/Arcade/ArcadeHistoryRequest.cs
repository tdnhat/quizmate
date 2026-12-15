using System.ComponentModel.DataAnnotations;
using QuizMate.Contracts.Common;

namespace QuizMate.Contracts.Arcade
{
    public sealed class ArcadeHistoryRequest : PagingRequest, IValidatableObject
    {
        public ArcadeHistoryRequest()
        {
            PageSize = 20;
        }

        public int? TopicId { get; set; }

        public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
        {
            if ((long)Page * PageSize > int.MaxValue)
            {
                yield return new ValidationResult("Invalid page or page size.", [nameof(Page)]);
            }
        }
    }
}
