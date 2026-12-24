using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Grading;
using QuizMate.Domain.Quizzes.Validation;

namespace QuizMate.Domain.Quizzes.Entities
{
    public partial class Question
    {
        public static bool UsesCodeInput(string? gradingConfig) => QuestionGradingConfig.Parse(gradingConfig).CodeInput;

        public QuestionAnswerKey GetAnswerKey()
        {
            var answers = Answers.OrderBy(answer => answer.Index).ToList();
            switch (QuestionType)
            {
                case QuestionType.FillInTheBlank:
                    return new QuestionAnswerKey([], answers.Select(answer => answer.Text).ToList());
                case QuestionType.Matching:
                    return new QuestionAnswerKey([], answers
                        .Where(answer => answer.MatchText != null)
                        .Select(answer => $"{answer.Text} → {answer.MatchText}")
                        .ToList());
                case QuestionType.Ordering:
                    var ordered = answers.OrderBy(answer => answer.OrderIndex ?? answer.Index).ToList();
                    return new QuestionAnswerKey(ordered.Select(answer => answer.Id).ToList()
                        , ordered.Select(answer => answer.Text).ToList());
                default:
                    var correct = answers.Where(answer => answer.IsCorrect).ToList();
                    return new QuestionAnswerKey(correct.Select(answer => answer.Id).ToList()
                        , correct.Select(answer => answer.Text).ToList());
            }
        }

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
            , GradingConfig
            , OutlineTitle
            , SectionName);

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
            , GradingConfig
            , OutlineTitle
            , SectionName);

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
            if (draft.OutlineTitle?.Length > 160 || draft.SectionName?.Length > 160)
                throw new BadRequestException("Question titles and section names must not exceed 160 characters.");
            OutlineTitle = string.IsNullOrWhiteSpace(draft.OutlineTitle) ? null : draft.OutlineTitle.Trim();
            SectionName = string.IsNullOrWhiteSpace(draft.SectionName) ? null : draft.SectionName.Trim();
            GradingConfig = QuestionGradingConfig.NormalizeAndValidate(draft.GradingConfig);
        }

        internal IReadOnlyList<QuizPublishError> GetPublishErrors(int questionIndex) =>
            FindProblems(Text
                    , QuestionType
                    , Points
                    , TimeLimitSeconds
                    , Answers.OrderBy(answer => answer.Index)
                        .Select(answer => new AnswerDraft(answer.Id, answer.Text, answer.IsCorrect, answer.Explanation, answer.MatchText, answer.OrderIndex))
                        .ToList())
                .Select(problem => new QuizPublishError(questionIndex, problem.Field, problem.Message, Id > 0 ? Id : null))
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

            var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            foreach (var answer in answers)
            {
                var value = answer.Text?.Trim();
                if (!string.IsNullOrEmpty(value) && !seen.Add(value))
                {
                    yield return ("answers", $"Two answers say “{value}”.");
                    break;
                }
            }

            var validator = QuestionValidatorFactory.Find(questionType);
            if (validator == null)
            {
                yield return ("questionType", $"Unsupported question type '{questionType}'.");
                yield break;
            }

            foreach (var problem in validator.Validate(answers))
            {
                yield return problem;
            }
        }
    }
}
