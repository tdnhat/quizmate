using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Quizzes.Grading;

namespace QuizMate.Domain.QuestionBank.Entities
{
    public partial class QuestionBankItem
    {
        public static QuestionBankItem Create(int ownerId
            , bool isPublic
            , int subjectId
            , int? topicId
            , CognitiveLevel cognitiveLevel
            , QuestionType questionType
            , ContentFormat contentFormat
            , string text
            , int points
            , int? timeLimitSeconds
            , string? imageUrl
            , string? audioUrl
            , string? explanation
            , string? gradingConfig
            , IEnumerable<string> tags
            , IReadOnlyList<AnswerDraft> answers)
        {
            if (ownerId <= 0)
            {
                throw new BadRequestException("A valid owner is required.");
            }

            var item = new QuestionBankItem { OwnerId = ownerId };
            item.Update(isPublic
                , subjectId
                , topicId
                , cognitiveLevel
                , questionType
                , contentFormat
                , text
                , points
                , timeLimitSeconds
                , imageUrl
                , audioUrl
                , explanation
                , gradingConfig
                , tags
                , answers);
            return item;
        }

        public void Update(bool isPublic
            , int subjectId
            , int? topicId
            , CognitiveLevel cognitiveLevel
            , QuestionType questionType
            , ContentFormat contentFormat
            , string text
            , int points
            , int? timeLimitSeconds
            , string? imageUrl
            , string? audioUrl
            , string? explanation
            , string? gradingConfig
            , IEnumerable<string> tags
            , IReadOnlyList<AnswerDraft> answers)
        {
            if (subjectId <= 0)
            {
                throw new BadRequestException("A valid subject is required.");
            }

            var draft = new QuestionDraft(null
                , text ?? string.Empty
                , questionType
                , points
                , imageUrl
                , explanation
                , answers
                , timeLimitSeconds
                , topicId
                , cognitiveLevel
                , contentFormat
                , audioUrl
                , gradingConfig);

            Question.EnsurePublishable(draft);

            IsPublic = isPublic;
            SubjectId = subjectId;
            TopicId = topicId;
            CognitiveLevel = Enum.IsDefined(cognitiveLevel) ? cognitiveLevel : CognitiveLevel.Understand;
            QuestionType = questionType;
            ContentFormat = Enum.IsDefined(contentFormat) ? contentFormat : ContentFormat.MarkdownLatex;
            Text = draft.Text.Trim();
            Points = points;
            TimeLimitSeconds = timeLimitSeconds;
            ImageUrl = string.IsNullOrWhiteSpace(imageUrl) ? null : imageUrl.Trim();
            AudioUrl = string.IsNullOrWhiteSpace(audioUrl) ? null : audioUrl.Trim();
            Explanation = string.IsNullOrWhiteSpace(explanation) ? null : explanation.Trim();
            GradingConfig = QuestionGradingConfig.NormalizeAndValidate(gradingConfig);
            Tags = tags
                .Where(tag => !string.IsNullOrWhiteSpace(tag))
                .Select(tag => tag.Trim())
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList();

            Answers.Clear();
            for (var index = 0; index < answers.Count; index++)
            {
                Answers.Add(QuestionBankAnswer.Create(answers[index], index));
            }
        }

        public bool IsOwnedBy(int userId) => OwnerId == userId;

        public QuestionDraft ToQuestionDraft() => new(null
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
    }
}
