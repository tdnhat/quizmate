using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Domain.Exceptions
{
    /// <summary>Carries every publish error so the Studio can show them together.</summary>
    public sealed class QuizPublishValidationException : BadRequestException
    {
        public QuizPublishValidationException(IReadOnlyList<QuizPublishError> errors)
            : base(errors.Count > 0 ? errors[0].Message : "The quiz cannot be published.")
        {
            Errors = errors;
        }

        public IReadOnlyList<QuizPublishError> Errors { get; }
    }
}
