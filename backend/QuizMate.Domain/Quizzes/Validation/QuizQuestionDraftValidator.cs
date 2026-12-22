using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Domain.Quizzes.Validation;

/// <summary>Public facade validating a <see cref="QuestionDraft"/> against all registered question type validators.</summary>
public static class QuizQuestionDraftValidator
{
    public static IReadOnlyList<(string Field, string Message)> Validate(QuestionDraft draft)
    {
        ArgumentNullException.ThrowIfNull(draft);

        var errors = new List<(string Field, string Message)>();
        if (string.IsNullOrWhiteSpace(draft.Text))
        {
            errors.Add(("text", "Question text is required."));
        }

        if (draft.Points <= 0)
        {
            errors.Add(("points", "Question points must be greater than zero."));
        }

        var validator = QuestionValidatorFactory.Find(draft.QuestionType);
        if (validator is null)
        {
            errors.Add(("questionType", $"Unsupported question type '{draft.QuestionType}'."));
            return errors;
        }

        errors.AddRange(validator.Validate(draft.Answers));
        return errors;
    }
}
