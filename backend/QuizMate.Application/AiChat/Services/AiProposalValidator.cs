using QuizMate.Application.Common;
using QuizMate.Contracts.AiChat.Responses;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Quizzes.Validation;

namespace QuizMate.Application.AiChat.Services;

internal static class AiProposalValidator
{
    public static (List<AiProposedQuestion> ValidQuestions, List<string> Errors) Validate(
        AiProposalPayload? payload,
        bool requireExplanations)
    {
        var validQuestions = new List<AiProposedQuestion>();
        var errors = new List<string>();

        if (payload?.Questions is not { Count: > 0 })
        {
            errors.Add("Proposal must contain a non-empty 'questions' array.");
            return (validQuestions, errors);
        }

        for (var index = 0; index < payload.Questions.Count; index++)
        {
            var question = payload.Questions[index];
            var questionErrors = new List<string>();

            if (!EnumValues.TryParse<QuestionType>(question.QuestionType, out var questionType))
            {
                questionErrors.Add($"Question #{index + 1}: invalid questionType '{question.QuestionType}'.");
            }

            if (!EnumValues.TryParse<CognitiveLevel>(question.CognitiveLevel, out var cognitiveLevel))
            {
                questionErrors.Add($"Question #{index + 1}: invalid cognitiveLevel '{question.CognitiveLevel}'.");
            }

            if (requireExplanations
                && string.IsNullOrWhiteSpace(question.Explanation)
                && (question.Answers is null || !question.Answers.Any(answer => !string.IsNullOrWhiteSpace(answer.Explanation))))
            {
                questionErrors.Add($"Question #{index + 1}: explanation is required.");
            }

            if (questionErrors.Count == 0)
            {
                var answerDrafts = (question.Answers ?? [])
                    .Select(answer => new AnswerDraft(
                        Id: null,
                        Text: answer.Text ?? string.Empty,
                        IsCorrect: answer.IsCorrect,
                        Explanation: answer.Explanation,
                        MatchText: answer.MatchText,
                        OrderIndex: answer.OrderIndex))
                    .ToList();

                var draft = new QuestionDraft(
                    Id: null,
                    Text: question.Text ?? string.Empty,
                    QuestionType: questionType,
                    Points: question.Points,
                    ImageUrl: null,
                    Explanation: question.Explanation,
                    Answers: answerDrafts,
                    CognitiveLevel: cognitiveLevel);

                foreach (var (field, message) in QuizQuestionDraftValidator.Validate(draft))
                {
                    questionErrors.Add($"Question #{index + 1} ({field}): {message}");
                }
            }

            if (questionErrors.Count == 0)
            {
                validQuestions.Add(question with
                {
                    Explanation = requireExplanations ? question.Explanation : null,
                    Answers = (question.Answers ?? [])
                        .Select(answer => answer with
                        {
                            Explanation = requireExplanations ? answer.Explanation : null,
                        })
                        .ToList(),
                });
            }
            else
            {
                errors.AddRange(questionErrors);
            }
        }

        return (validQuestions, errors);
    }
}
