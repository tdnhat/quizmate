using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Application.Quizzes.Commands.Quizzes
{
    internal static class QuizDraftVersion
    {
        /// <summary>Rejects a change made from a stale copy of the draft; a missing version skips the check.</summary>
        public static void EnsureCurrent(Quiz quiz, uint? expectedDraftVersion)
        {
            if (expectedDraftVersion.HasValue && expectedDraftVersion.Value != quiz.Version)
            {
                throw new ConflictException("This draft changed elsewhere. Reload to continue.");
            }
        }
    }
}
