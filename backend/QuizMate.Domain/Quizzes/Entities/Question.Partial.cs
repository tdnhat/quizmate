using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Domain.Quizzes.Entities
{
    public partial class Question
    {
        internal static void EnsurePublishable(QuestionDraft draft) =>
            EnsureValid(draft.Text
                , draft.QuestionType
                , draft.Points
                , draft.TimeLimitSeconds
                , draft.Answers);

        internal QuestionDraft ToDraft() => new(Id
            , Text
            , QuestionType
            , Points
            , ImageUrl
            , Explanation
            , Answers.OrderBy(answer => answer.Index)
                .Select(answer => new AnswerDraft(answer.Id
                    , answer.Text
                    , answer.IsCorrect
                    , answer.Explanation
                    , answer.MatchText
                    , answer.OrderIndex))
                .ToList()
            , TimeLimitSeconds
            , TopicId
            , CognitiveLevel
            , ContentFormat
            , AudioUrl
            , GradingConfig);

        public QuestionDraft ToNewQuestionDraft() => new(null
            , Text
            , QuestionType
            , Points
            , ImageUrl
            , Explanation
            , Answers.OrderBy(answer => answer.Index)
                .Select(answer => new AnswerDraft(null
                    , answer.Text
                    , answer.IsCorrect
                    , answer.Explanation
                    , answer.MatchText
                    , answer.OrderIndex))
                .ToList()
            , TimeLimitSeconds
            , TopicId
            , CognitiveLevel
            , ContentFormat
            , AudioUrl
            , GradingConfig);

        internal static Question Create(QuestionDraft draft, int index, bool strictValidation = true)
        {
            var question = new Question();
            question.UpdateContent(draft, index, strictValidation);
            question.Answers = draft.Answers.Select((answer, answerIndex) => Answer.Create(answer, answerIndex)).ToList();
            return question;
        }

        internal void Update(QuestionDraft draft, int index, bool strictValidation = true)
        {
            UpdateContent(draft, index, strictValidation);

            var keep = draft.Answers.Where(answer => answer.Id.HasValue).Select(answer => answer.Id!.Value).ToHashSet();
            Answers.RemoveAll(answer => !keep.Contains(answer.Id));

            for (var answerIndex = 0; answerIndex < draft.Answers.Count; answerIndex++)
            {
                var answerDraft = draft.Answers[answerIndex];
                var existing = answerDraft.Id.HasValue ? Answers.FirstOrDefault(answer => answer.Id == answerDraft.Id) : null;
                if (existing == null)
                {
                    Answers.Add(Answer.Create(answerDraft, answerIndex));
                }
                else
                {
                    existing.Update(answerDraft, answerIndex);
                }
            }
        }

        private void UpdateContent(QuestionDraft draft, int index, bool strictValidation)
        {
            if (draft.Points < 1)
            {
                throw new BadRequestException("A question must be worth at least 1 point.");
            }

            if (draft.TimeLimitSeconds is < MinTimeLimitSeconds or > MaxTimeLimitSeconds)
            {
                throw new BadRequestException(
                    $"A question time limit must be between {MinTimeLimitSeconds} and {MaxTimeLimitSeconds} seconds.");
            }

            if (strictValidation)
            {
                EnsurePublishable(draft);
            }

            Index = index;
            Text = draft.Text ?? string.Empty;
            QuestionType = draft.QuestionType;
            Points = draft.Points;
            TimeLimitSeconds = draft.TimeLimitSeconds;
            ImageUrl = draft.ImageUrl;
            AudioUrl = string.IsNullOrWhiteSpace(draft.AudioUrl) ? null : draft.AudioUrl.Trim();
            Explanation = draft.Explanation;
            TopicId = draft.TopicId;
            CognitiveLevel = Enum.IsDefined(draft.CognitiveLevel) ? draft.CognitiveLevel : CognitiveLevel.Understand;
            ContentFormat = Enum.IsDefined(draft.ContentFormat) ? draft.ContentFormat : ContentFormat.MarkdownLatex;
            GradingConfig = string.IsNullOrWhiteSpace(draft.GradingConfig) ? null : draft.GradingConfig.Trim();
        }

        internal IReadOnlyList<QuizPublishError> GetPublishErrors(int questionIndex) =>
            FindProblems(Text
                    , QuestionType
                    , Points
                    , TimeLimitSeconds
                    , Answers.OrderBy(answer => answer.Index)
                        .Select(answer => new AnswerDraft(answer.Id, answer.Text, answer.IsCorrect, answer.Explanation, answer.MatchText, answer.OrderIndex))
                        .ToList())
                .Select(problem => new QuizPublishError(questionIndex, problem.Field, problem.Message))
                .ToList();

        private static void EnsureValid(string text
            , QuestionType questionType
            , int points
            , int? timeLimitSeconds
            , IReadOnlyList<AnswerDraft> answers)
        {
            var problem = FindProblems(text, questionType, points, timeLimitSeconds, answers).FirstOrDefault();
            if (problem != default)
            {
                throw new BadRequestException(problem.Message);
            }
        }

        /// <summary>Lists every reason the question cannot be published, so authors see them all at once.</summary>
        private static IEnumerable<(string Field, string Message)> FindProblems(string text
            , QuestionType questionType
            , int points
            , int? timeLimitSeconds
            , IReadOnlyList<AnswerDraft> answers)
        {
            if (string.IsNullOrWhiteSpace(text))
            {
                yield return ("text", "A question must have text.");
            }

            if (points < 1)
            {
                yield return ("points", "A question must be worth at least 1 point.");
            }

            if (timeLimitSeconds is < MinTimeLimitSeconds or > MaxTimeLimitSeconds)
            {
                yield return ("timeLimitSeconds"
                    , $"A question time limit must be between {MinTimeLimitSeconds} and {MaxTimeLimitSeconds} seconds.");
            }

            if (answers.Any(answer => string.IsNullOrWhiteSpace(answer.Text)))
            {
                yield return ("answers", "An answer must have text.");
            }

            switch (questionType)
            {
                case QuestionType.SingleChoice:
                    if (answers.Count < MinAnswers)
                    {
                        yield return ("answers", $"A single-choice question must have at least {MinAnswers} answers.");
                    }

                    if (answers.Count(answer => answer.IsCorrect) != 1)
                    {
                        yield return ("answers", "A single-choice question must have exactly one correct answer.");
                    }
                    break;

                case QuestionType.MultipleChoice:
                    if (answers.Count < MinAnswers)
                    {
                        yield return ("answers", $"A multiple-choice question must have at least {MinAnswers} answers.");
                    }

                    if (!answers.Any(answer => answer.IsCorrect))
                    {
                        yield return ("answers", "A multiple-choice question must have at least one correct answer.");
                    }
                    break;

                case QuestionType.TrueFalse:
                    if (answers.Count != 2)
                    {
                        yield return ("answers", "A true/false question must have exactly 2 answers.");
                    }

                    if (answers.Count(answer => answer.IsCorrect) != 1)
                    {
                        yield return ("answers", "A true/false question must have exactly one correct answer.");
                    }
                    break;

                case QuestionType.FillInTheBlank:
                    if (answers.Count < 1)
                    {
                        yield return ("answers", "A fill-in-the-blank question must have at least 1 accepted answer.");
                    }

                    if (!answers.Any(answer => answer.IsCorrect))
                    {
                        yield return ("answers", "A fill-in-the-blank question must mark at least one accepted answer as correct.");
                    }
                    break;

                case QuestionType.Matching:
                    if (answers.Count < MinAnswers)
                    {
                        yield return ("answers", $"A matching question must have at least {MinAnswers} pairs.");
                    }

                    if (answers.Any(answer => string.IsNullOrWhiteSpace(answer.MatchText)))
                    {
                        yield return ("answers", "Every matching pair must have both left text and match text.");
                    }
                    break;

                case QuestionType.Ordering:
                    if (answers.Count < MinAnswers)
                    {
                        yield return ("answers", $"An ordering question must have at least {MinAnswers} items.");
                    }

                    var orderSet = answers
                        .Where(answer => answer.OrderIndex.HasValue)
                        .Select(answer => answer.OrderIndex!.Value)
                        .ToHashSet();

                    if (orderSet.Count != answers.Count
                        || Enumerable.Range(0, answers.Count).Any(expected => !orderSet.Contains(expected)))
                    {
                        yield return ("answers", $"Ordering items must have unique orderIndex values from 0 to {answers.Count - 1}.");
                    }
                    break;
            }
        }
    }
}
