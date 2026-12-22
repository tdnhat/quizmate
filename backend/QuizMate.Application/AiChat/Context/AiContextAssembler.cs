using System.Text;
using Microsoft.EntityFrameworkCore;
using QuizMate.Contracts.AiChat.Requests;
using QuizMate.Domain.AiChat.Entities;
using QuizMate.Domain.Analytics.Repositories;
using QuizMate.Domain.Curriculum.Repositories;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Quizzes.Repositories;
using QuizMate.Domain.Results.Repositories;

namespace QuizMate.Application.AiChat.Context;

internal sealed class AiContextAssembler : IAiContextAssembler
{
    private const int ExistingQuestionPreviewLength = 120;
    private const int MaxExistingQuestionsInPrompt = 40;
    private const int MaxIncorrectAnswersInTutorPrompt = 10;

    private readonly IQuizRepository _quizRepo;
    private readonly ITopicRepository _topicRepo;
    private readonly IResultRepository _resultRepo;
    private readonly IMistakeEntryRepository _mistakeEntryRepo;
    private readonly IStudentTopicMasteryRepository _studentTopicMasteryRepo;

    public AiContextAssembler(
        IQuizRepository quizRepo,
        ITopicRepository topicRepo,
        IResultRepository resultRepo,
        IMistakeEntryRepository mistakeEntryRepo,
        IStudentTopicMasteryRepository studentTopicMasteryRepo)
    {
        _quizRepo = quizRepo;
        _topicRepo = topicRepo;
        _resultRepo = resultRepo;
        _mistakeEntryRepo = mistakeEntryRepo;
        _studentTopicMasteryRepo = studentTopicMasteryRepo;
    }

    public async Task<IReadOnlyList<AiChatTurn>> BuildTurnsAsync(
        AiConversation conversation,
        SendAiMessageRequest request,
        int maxHistoryMessages,
        CancellationToken cancellationToken)
    {
        var turns = new List<AiChatTurn>();

        var systemPrompt = conversation.Mode == AiConversationMode.StudioCopilot
            ? await BuildStudioCopilotSystemPromptAsync(conversation, request, cancellationToken)
            : await BuildStudyTutorSystemPromptAsync(conversation, cancellationToken);

        turns.Add(new AiChatTurn(AiChatTurnRole.System, systemPrompt));

        var priorMessages = conversation.Messages
            .OrderBy(message => message.CreatedAt)
            .ThenBy(message => message.Id)
            .TakeLast(Math.Max(1, maxHistoryMessages))
            .ToList();

        foreach (var message in priorMessages)
        {
            var role = message.Role == AiMessageRole.Assistant
                ? AiChatTurnRole.Assistant
                : AiChatTurnRole.User;
            turns.Add(new AiChatTurn(role, message.Content));
        }

        turns.Add(new AiChatTurn(AiChatTurnRole.User, BuildCurrentUserPrompt(request)));
        return turns;
    }

    private async Task<string> BuildStudioCopilotSystemPromptAsync(
        AiConversation conversation,
        SendAiMessageRequest request,
        CancellationToken cancellationToken)
    {
        var builder = new StringBuilder();
        builder.AppendLine("You are QuizMate Studio Copilot, an expert educator assistant helping teachers draft and refine quiz questions.");
        builder.AppendLine("Respond clearly and concisely in the same language as the user.");

        if (conversation.QuizId is int quizId)
        {
            var quiz = await _quizRepo.GetQuery()
                .AsNoTracking()
                .Where(item => item.Id == quizId)
                .Select(item => new
                {
                    item.Title,
                    item.Description,
                    item.EducationStage,
                    item.Difficulty,
                    CurriculumName = item.Curriculum != null ? item.Curriculum.Name : null,
                    GradeName = item.Grade != null ? item.Grade.Name : null,
                    SubjectName = item.Subject.Name,
                    TopicName = item.PrimaryTopic != null ? item.PrimaryTopic.Name : null,
                    TopicDescription = item.PrimaryTopic != null ? item.PrimaryTopic.Description : null,
                    ParentTopicName = item.PrimaryTopic != null && item.PrimaryTopic.ParentTopic != null
                        ? item.PrimaryTopic.ParentTopic.Name
                        : null,
                    SubTopicNames = item.PrimaryTopic != null
                        ? item.PrimaryTopic.SubTopics
                            .Where(sub => sub.IsActive)
                            .OrderBy(sub => sub.DisplayOrder)
                            .Select(sub => sub.Name)
                            .Take(10)
                            .ToList()
                        : new List<string>(),
                    ExistingQuestions = item.Questions
                        .OrderBy(question => question.Index)
                        .Select(question => new
                        {
                            question.Id,
                            question.Index,
                            question.QuestionType,
                            question.CognitiveLevel,
                            question.Text,
                        })
                        .Take(MaxExistingQuestionsInPrompt)
                        .ToList(),
                })
                .FirstOrDefaultAsync(cancellationToken);

            if (quiz is not null)
            {
                builder.AppendLine();
                builder.AppendLine("Active quiz draft context:");
                builder.AppendLine($"- Title: {quiz.Title}");
                if (!string.IsNullOrWhiteSpace(quiz.Description))
                {
                    builder.AppendLine($"- Description: {quiz.Description}");
                }

                builder.AppendLine($"- Stage: {quiz.EducationStage}, Difficulty: {quiz.Difficulty}");
                if (!string.IsNullOrWhiteSpace(quiz.CurriculumName))
                {
                    builder.AppendLine($"- Curriculum: {quiz.CurriculumName}");
                }

                if (!string.IsNullOrWhiteSpace(quiz.GradeName))
                {
                    builder.AppendLine($"- Grade: {quiz.GradeName}");
                }

                builder.AppendLine($"- Subject: {quiz.SubjectName}");
                if (!string.IsNullOrWhiteSpace(quiz.TopicName))
                {
                    builder.AppendLine($"- Primary Topic: {quiz.TopicName}");
                    if (!string.IsNullOrWhiteSpace(quiz.TopicDescription))
                    {
                        builder.AppendLine($"  Description: {quiz.TopicDescription}");
                    }

                    if (!string.IsNullOrWhiteSpace(quiz.ParentTopicName))
                    {
                        builder.AppendLine($"  Parent Topic: {quiz.ParentTopicName}");
                    }

                    if (quiz.SubTopicNames.Count > 0)
                    {
                        builder.AppendLine($"  Subtopics: {string.Join(", ", quiz.SubTopicNames)}");
                    }
                }

                if (quiz.ExistingQuestions.Count > 0)
                {
                    builder.AppendLine($"- Existing draft questions ({quiz.ExistingQuestions.Count}, avoid duplicating):");
                    foreach (var question in quiz.ExistingQuestions)
                    {
                        var snippet = Truncate(question.Text.ReplaceLineEndings(" "), ExistingQuestionPreviewLength);
                        builder.AppendLine($"  #{question.Index + 1} [id={question.Id}, {question.QuestionType}, {question.CognitiveLevel}] {snippet}");
                    }
                }
            }
        }

        if (conversation.TopicId is int topicId)
        {
            await AppendTopicContextAsync(builder, topicId, cancellationToken);
        }

        if (request.RequestProposal)
        {
            builder.AppendLine();
            builder.AppendLine("Output a valid JSON proposal matching AiProposalPayload:");
            builder.AppendLine("- action: 'Append' or 'ReplaceQuestions'");
            builder.AppendLine("- summary: brief description of what was generated");
            builder.AppendLine("- questions: array of { targetQuestionId, text, questionType, cognitiveLevel, points, explanation, answers }");
            builder.AppendLine("- Allowed questionType values: SingleChoice, MultipleChoice, TrueFalse, FillInTheBlank, Matching, Ordering.");
            builder.AppendLine("- Allowed cognitiveLevel values: Remember, Understand, Apply, Analyze.");
            builder.AppendLine("- Answers rules: SingleChoice (exactly 1 isCorrect), MultipleChoice (>=1 isCorrect), TrueFalse (exactly 2 answers, 1 isCorrect), FillInTheBlank (>=1 non-empty accepted answer), Matching (>=2 answers with non-empty text and matchText), Ordering (>=2 answers with unique orderIndex starting from 0).");
            if (request.QuestionCount is int count)
            {
                builder.AppendLine($"- Requested question count: {count}");
            }

            if (request.QuestionTypes is { Count: > 0 })
            {
                builder.AppendLine($"- Preferred question types: {string.Join(", ", request.QuestionTypes)}");
            }

            if (request.CognitiveLevels is { Count: > 0 })
            {
                builder.AppendLine($"- Preferred cognitive levels: {string.Join(", ", request.CognitiveLevels)}");
            }

            builder.AppendLine($"- Include explanations: {(request.IncludeExplanations ? "yes (every question must have explanation)" : "optional")}");
        }

        return builder.ToString().TrimEnd();
    }

    private async Task<string> BuildStudyTutorSystemPromptAsync(
        AiConversation conversation,
        CancellationToken cancellationToken)
    {
        var builder = new StringBuilder();
        builder.AppendLine("You are QuizMate Study Tutor, a supportive tutor guiding students step by step.");
        builder.AppendLine("Respond clearly in the same language as the student. Ask guiding questions instead of only giving final answers when appropriate.");
        builder.AppendLine("Never fabricate official quiz answers or reveal unreleased exam solutions.");

        if (conversation.TopicId is int topicId)
        {
            await AppendTopicContextAsync(builder, topicId, cancellationToken);
            await AppendMasteryContextAsync(builder, conversation.UserId, topicId, cancellationToken);
        }

        if (conversation.ResultId is int resultId)
        {
            await AppendResultContextAsync(builder, resultId, cancellationToken);
        }

        if (conversation.MistakeEntryId is int mistakeEntryId)
        {
            await AppendMistakeContextAsync(builder, mistakeEntryId, cancellationToken);
        }

        return builder.ToString().TrimEnd();
    }

    private async Task AppendMasteryContextAsync(
        StringBuilder builder,
        int studentId,
        int topicId,
        CancellationToken cancellationToken)
    {
        var rows = await _studentTopicMasteryRepo.GetQuery()
            .AsNoTracking()
            .Where(row => row.StudentId == studentId && row.TopicId == topicId)
            .OrderBy(row => row.CognitiveLevel)
            .Select(row => new { row.CognitiveLevel, row.MasteryScore, row.TotalAttempted, row.TotalCorrect })
            .ToListAsync(cancellationToken);

        if (rows.Count == 0)
        {
            return;
        }

        builder.AppendLine();
        builder.AppendLine("Student mastery on this topic:");
        foreach (var row in rows)
        {
            builder.AppendLine($"- {row.CognitiveLevel}: {row.MasteryScore:0.#}% ({row.TotalCorrect}/{row.TotalAttempted} correct)");
        }
    }

    private async Task AppendResultContextAsync(
        StringBuilder builder,
        int resultId,
        CancellationToken cancellationToken)
    {
        var result = await _resultRepo.GetQuery(item => item.Id == resultId)
            .AsNoTracking()
            .Select(item => new
            {
                QuizTitle = item.Quiz.Title,
                item.Score,
                item.MaxScore,
                item.IsPassed,
                IncorrectAnswers = item.ResultAnswers
                    .Where(answer => !answer.IsCorrect)
                    .OrderBy(answer => answer.Question.Index)
                    .Take(MaxIncorrectAnswersInTutorPrompt)
                    .Select(answer => new
                    {
                        QuestionText = answer.Question.Text,
                        answer.Question.QuestionType,
                        answer.Question.CognitiveLevel,
                        answer.Question.Explanation,
                        CorrectAnswers = answer.Question.Answers
                            .Where(option => option.IsCorrect)
                            .Select(option => option.Text)
                            .ToList(),
                    })
                    .ToList(),
            })
            .SingleOrDefaultAsync(cancellationToken);

        if (result is null)
        {
            return;
        }

        builder.AppendLine();
        builder.AppendLine($"Released quiz result context ({result.QuizTitle}):");
        builder.AppendLine($"- Score: {result.Score:0.##}/{result.MaxScore:0.##} ({(result.IsPassed ? "Passed" : "Not passed")})");

        if (result.IncorrectAnswers.Count > 0)
        {
            builder.AppendLine("- Missed questions:");
            for (var index = 0; index < result.IncorrectAnswers.Count; index++)
            {
                var missed = result.IncorrectAnswers[index];
                builder.AppendLine($"  {index + 1}. [{missed.QuestionType}, {missed.CognitiveLevel}] {Truncate(missed.QuestionText.ReplaceLineEndings(" "), 240)}");
                if (missed.CorrectAnswers.Count > 0)
                {
                    builder.AppendLine($"     Correct answer(s): {string.Join("; ", missed.CorrectAnswers)}");
                }

                if (!string.IsNullOrWhiteSpace(missed.Explanation))
                {
                    builder.AppendLine($"     Explanation: {Truncate(missed.Explanation.ReplaceLineEndings(" "), 300)}");
                }
            }
        }
    }

    private async Task AppendMistakeContextAsync(
        StringBuilder builder,
        int mistakeEntryId,
        CancellationToken cancellationToken)
    {
        var entry = await _mistakeEntryRepo.GetQuery(item => item.Id == mistakeEntryId)
            .AsNoTracking()
            .Select(item => new
            {
                item.WrongCount,
                item.CognitiveLevel,
                QuestionText = item.Question.Text,
                item.Question.QuestionType,
                item.Question.Explanation,
                CorrectAnswers = item.Question.Answers
                    .Where(option => option.IsCorrect)
                    .Select(option => option.Text)
                    .ToList(),
            })
            .SingleOrDefaultAsync(cancellationToken);

        if (entry is null)
        {
            return;
        }

        builder.AppendLine();
        builder.AppendLine("Mistake notebook entry context:");
        builder.AppendLine($"- Question [{entry.QuestionType}, {entry.CognitiveLevel}, missed {entry.WrongCount}x]: {Truncate(entry.QuestionText.ReplaceLineEndings(" "), 320)}");
        if (entry.CorrectAnswers.Count > 0)
        {
            builder.AppendLine($"- Correct answer(s): {string.Join("; ", entry.CorrectAnswers)}");
        }

        if (!string.IsNullOrWhiteSpace(entry.Explanation))
        {
            builder.AppendLine($"- Explanation: {Truncate(entry.Explanation.ReplaceLineEndings(" "), 360)}");
        }
    }

    private async Task AppendTopicContextAsync(
        StringBuilder builder,
        int topicId,
        CancellationToken cancellationToken)
    {
        var topic = await _topicRepo.GetQuery()
            .AsNoTracking()
            .Where(item => item.Id == topicId)
            .Select(item => new
            {
                item.Name,
                item.Description,
                SubjectName = item.Subject.Name,
                GradeName = item.Subject.Grade.Name,
                ParentTopicName = item.ParentTopic != null ? item.ParentTopic.Name : null,
                SubTopicNames = item.SubTopics
                    .Where(sub => sub.IsActive)
                    .OrderBy(sub => sub.DisplayOrder)
                    .Select(sub => sub.Name)
                    .Take(10)
                    .ToList(),
            })
            .FirstOrDefaultAsync(cancellationToken);

        if (topic is null)
        {
            return;
        }

        builder.AppendLine();
        builder.AppendLine("Selected topic context:");
        builder.AppendLine($"- Grade: {topic.GradeName}, Subject: {topic.SubjectName}, Topic: {topic.Name}");
        if (!string.IsNullOrWhiteSpace(topic.Description))
        {
            builder.AppendLine($"- Description: {topic.Description}");
        }

        if (!string.IsNullOrWhiteSpace(topic.ParentTopicName))
        {
            builder.AppendLine($"- Parent Topic: {topic.ParentTopicName}");
        }

        if (topic.SubTopicNames.Count > 0)
        {
            builder.AppendLine($"- Subtopics: {string.Join(", ", topic.SubTopicNames)}");
        }
    }

    private static string BuildCurrentUserPrompt(SendAiMessageRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.SourceText))
        {
            return request.Content.Trim();
        }

        return $"""
            {request.Content.Trim()}

            --- Source Material ---
            {request.SourceText.Trim()}
            """;
    }

    private static string Truncate(string value, int maxLength) =>
        value.Length <= maxLength ? value : value[..maxLength] + "...";
}
