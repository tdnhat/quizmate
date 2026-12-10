using System.Linq.Expressions;
using QuizEntity = QuizMate.Domain.Quizzes.Entities.Quiz;

namespace QuizMate.Contracts.Quizzes.Responses
{
    /// <summary>Binds a (quiz, content) projection to the quiz's draft or to its current published copy.</summary>
    internal static class QuizContentSelection
    {
        internal static Expression<Func<QuizEntity, T>> ForDraft<T>(Expression<Func<QuizEntity, QuizEntity, T>> selection)
        {
            var quiz = Expression.Parameter(typeof(QuizEntity), "quiz");
            return Expression.Lambda<Func<QuizEntity, T>>(Expression.Invoke(selection, quiz, quiz), quiz);
        }

        /// <summary>Use only on quizzes that have a published copy.</summary>
        internal static Expression<Func<QuizEntity, T>> ForPublished<T>(Expression<Func<QuizEntity, QuizEntity, T>> selection)
        {
            var quiz = Expression.Parameter(typeof(QuizEntity), "quiz");
            var copy = Expression.Property(quiz, nameof(QuizEntity.PublishedQuiz));
            // EF inlines the invocation when it translates the query.
            return Expression.Lambda<Func<QuizEntity, T>>(Expression.Invoke(selection, quiz, copy), quiz);
        }
    }
}
