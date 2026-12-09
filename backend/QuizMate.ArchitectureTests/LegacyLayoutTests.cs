using System.Reflection;
using System.Runtime.CompilerServices;
using QuizMate.Application;
using QuizMate.Domain.Common;

namespace QuizMate.ArchitectureTests;

/// <summary>
/// Freezes the legacy layout described in docs/architecture/refactoring-guidelines.md. New code goes into the
/// feature-folder layout of Quiz Reviews, so a new type in a legacy namespace fails. Each migration pull request
/// removes the entries of the types it moves; a stale entry fails too. Step 8 of the roadmap deletes this test.
/// </summary>
public sealed class LegacyLayoutTests
{
    private static readonly Assembly[] Assemblies =
    [
        typeof(Entity).Assembly,
        typeof(QuizMate.Contracts.Common.PagingRequest).Assembly,
        typeof(DependencyInjection).Assembly,
        typeof(QuizMate.Infrastructure.DependencyInjection).Assembly,
    ];

    /// <summary>Namespaces that only hold code written before the reference layout.</summary>
    private static readonly HashSet<string> LegacyNamespaces =
    [
        "QuizMate.Domain.Entities",
        "QuizMate.Domain.Events",
        "QuizMate.Domain.Repositories",
        "QuizMate.Contracts.Account",
        "QuizMate.Contracts.Account.Register",
        "QuizMate.Contracts.Answer",
        "QuizMate.Contracts.Category",
        "QuizMate.Contracts.Question",
        "QuizMate.Contracts.Quiz",
        "QuizMate.Contracts.QuizSession",
        "QuizMate.Contracts.QuizSessionParticipant",
        "QuizMate.Contracts.Result",
        "QuizMate.Contracts.ResultAnswer",
        "QuizMate.Application.Account",
        "QuizMate.Application.Categories",
        "QuizMate.Application.Mappers",
        "QuizMate.Application.Quizzes",
        "QuizMate.Application.QuizSessions",
        "QuizMate.Application.Results",
        "QuizMate.Application.SavedQuizzes",
        "QuizMate.Infrastructure.Repositories",
    ];

    /// <summary>
    /// Types that belong in a legacy namespace in the target layout too: access rules and query extensions at an
    /// area root, and the repository base class.
    /// </summary>
    private static bool IsPermanent(Type type) =>
        type.Namespace!.StartsWith("QuizMate.Application.", StringComparison.Ordinal)
            && (type.Name.EndsWith("Access", StringComparison.Ordinal) || type.Name.EndsWith("QueryExtensions", StringComparison.Ordinal))
        || type.Namespace == "QuizMate.Infrastructure.Repositories" && type.Name == "Repository`1";

    /// <summary>The legacy types still waiting for migration. Remove entries as their feature moves; never add one.</summary>
    private static readonly HashSet<string> NotYetMigrated =
    [
        // Domain
        "QuizMate.Domain.Entities.Answer",
        "QuizMate.Domain.Entities.AnswerDraft",
        "QuizMate.Domain.Entities.AppUser",
        "QuizMate.Domain.Entities.Category",
        "QuizMate.Domain.Entities.Question",
        "QuizMate.Domain.Entities.QuestionDraft",
        "QuizMate.Domain.Entities.Quiz",
        "QuizMate.Domain.Entities.QuizDetails",
        "QuizMate.Domain.Entities.QuizSession",
        "QuizMate.Domain.Entities.QuizSessionAnswer",
        "QuizMate.Domain.Entities.QuizSessionParticipant",
        "QuizMate.Domain.Entities.Result",
        "QuizMate.Domain.Entities.ResultAnswer",
        "QuizMate.Domain.Entities.SavedQuiz",
        "QuizMate.Domain.Repositories.CategoryListing",
        "QuizMate.Domain.Repositories.ICategoryRepository",
        "QuizMate.Domain.Repositories.IQuizRepository",
        "QuizMate.Domain.Repositories.IQuizSessionRepository",
        "QuizMate.Domain.Repositories.IResultRepository",
        "QuizMate.Domain.Repositories.ISavedQuizRepository",
        "QuizMate.Domain.Repositories.QuizListFilter",

        // Contracts
        "QuizMate.Contracts.Account.AvatarResponse",
        "QuizMate.Contracts.Account.ChangePasswordDto",
        "QuizMate.Contracts.Account.LoginDto",
        "QuizMate.Contracts.Account.Register.RegisterDto",
        "QuizMate.Contracts.Account.RegisterResponse",
        "QuizMate.Contracts.Account.UpdateProfileDto",
        "QuizMate.Contracts.Account.UserResponse",
        "QuizMate.Contracts.Answer.AnswerDto",
        "QuizMate.Contracts.Answer.CreateAnswerRequestDto",
        "QuizMate.Contracts.Answer.UpdateAnswerRequestDto",
        "QuizMate.Contracts.Category.CategoryResponse",
        "QuizMate.Contracts.Category.CreateCategoryRequestDto",
        "QuizMate.Contracts.Category.UpdateCategoryRequestDto",
        "QuizMate.Contracts.Question.CreateQuestionRequestDto",
        "QuizMate.Contracts.Question.QuestionDto",
        "QuizMate.Contracts.Question.UpdateQuestionRequestDto",
        "QuizMate.Contracts.Quiz.CreateQuizRequestDto",
        "QuizMate.Contracts.Quiz.GenerateAiQuizRequestDto",
        "QuizMate.Contracts.Quiz.GeneratedQuizAnswerResponse",
        "QuizMate.Contracts.Quiz.GeneratedQuizDraftResponse",
        "QuizMate.Contracts.Quiz.GeneratedQuizQuestionResponse",
        "QuizMate.Contracts.Quiz.QuizQueryObject",
        "QuizMate.Contracts.Quiz.QuizResponse",
        "QuizMate.Contracts.Quiz.QuizSummaryResponse",
        "QuizMate.Contracts.Quiz.SavedQuizStatusResponse",
        "QuizMate.Contracts.Quiz.TakeQuizAnswerResponse",
        "QuizMate.Contracts.Quiz.TakeQuizQuestionResponse",
        "QuizMate.Contracts.Quiz.TakeQuizResponse",
        "QuizMate.Contracts.Quiz.ThumbnailResponse",
        "QuizMate.Contracts.Quiz.UpdateQuizRequestDto",
        "QuizMate.Contracts.QuizSession.AnswerResultDto",
        "QuizMate.Contracts.QuizSession.CreateQuizSessionRequestDto",
        "QuizMate.Contracts.QuizSession.CreateQuizSessionResponse",
        "QuizMate.Contracts.QuizSession.HostedQuizSessionResponse",
        "QuizMate.Contracts.QuizSession.JoinSessionRequestDto",
        "QuizMate.Contracts.QuizSession.LiveAnswerDto",
        "QuizMate.Contracts.QuizSession.LiveQuestionDto",
        "QuizMate.Contracts.QuizSession.ParticipantJoinedDto",
        "QuizMate.Contracts.QuizSession.ParticipantLeftDto",
        "QuizMate.Contracts.QuizSession.ParticipantResultDto",
        "QuizMate.Contracts.QuizSession.QuestionAnswerDto",
        "QuizMate.Contracts.QuizSession.QuestionStateDto",
        "QuizMate.Contracts.QuizSession.QuizSessionAnswerDto",
        "QuizMate.Contracts.QuizSession.QuizSessionDetailsResponse",
        "QuizMate.Contracts.QuizSession.QuizSessionDto",
        "QuizMate.Contracts.QuizSession.QuizSessionJoinInfoResponse",
        "QuizMate.Contracts.QuizSession.QuizSessionResultResponse",
        "QuizMate.Contracts.QuizSession.ScoreUpdateDto",
        "QuizMate.Contracts.QuizSession.SessionParticipantDto",
        "QuizMate.Contracts.QuizSession.SessionStatusUpdateDto",
        "QuizMate.Contracts.QuizSession.SubmitAnswerRequestDto",
        "QuizMate.Contracts.QuizSessionParticipant.QuizSessionParticipantDto",
        "QuizMate.Contracts.Result.CreateResultRequestDto",
        "QuizMate.Contracts.Result.ResultResponse",
        "QuizMate.Contracts.ResultAnswer.CreateResultAnswerRequestDto",
        "QuizMate.Contracts.ResultAnswer.ResultAnswerDto",

        // Application: Account
        "QuizMate.Application.Account.AccountService",
        "QuizMate.Application.Account.ChangePasswordCommand",
        "QuizMate.Application.Account.ChangePasswordHandler",
        "QuizMate.Application.Account.DestroyAvatarCommand",
        "QuizMate.Application.Account.DestroyAvatarHandler",
        "QuizMate.Application.Account.GetCurrentUserHandler",
        "QuizMate.Application.Account.GetCurrentUserQuery",
        "QuizMate.Application.Account.IAccountService",
        "QuizMate.Application.Account.LoginCommand",
        "QuizMate.Application.Account.LoginHandler",
        "QuizMate.Application.Account.RegisterCommand",
        "QuizMate.Application.Account.RegisterHandler",
        "QuizMate.Application.Account.UpdateProfileCommand",
        "QuizMate.Application.Account.UpdateProfileHandler",
        "QuizMate.Application.Account.UploadAvatarCommand",
        "QuizMate.Application.Account.UploadAvatarHandler",
        "QuizMate.Application.Mappers.UserMappers",

        // Application: Categories
        "QuizMate.Application.Categories.CategoryService",
        "QuizMate.Application.Categories.CreateCategoryCommand",
        "QuizMate.Application.Categories.CreateCategoryHandler",
        "QuizMate.Application.Categories.DeleteCategoryCommand",
        "QuizMate.Application.Categories.DeleteCategoryHandler",
        "QuizMate.Application.Categories.GetCategoriesHandler",
        "QuizMate.Application.Categories.GetCategoriesQuery",
        "QuizMate.Application.Categories.GetCategoryByIdHandler",
        "QuizMate.Application.Categories.GetCategoryByIdQuery",
        "QuizMate.Application.Categories.GetCategoryBySlugHandler",
        "QuizMate.Application.Categories.GetCategoryBySlugQuery",
        "QuizMate.Application.Categories.ICategoryService",
        "QuizMate.Application.Categories.ToggleFeaturedCategoryCommand",
        "QuizMate.Application.Categories.ToggleFeaturedCategoryHandler",
        "QuizMate.Application.Categories.UpdateCategoryCommand",
        "QuizMate.Application.Categories.UpdateCategoryHandler",

        // Application: Quizzes
        "QuizMate.Application.Quizzes.CreateQuizCommand",
        "QuizMate.Application.Quizzes.CreateQuizHandler",
        "QuizMate.Application.Quizzes.DeleteQuizCommand",
        "QuizMate.Application.Quizzes.DeleteQuizHandler",
        "QuizMate.Application.Quizzes.DestroyQuizImageCommand",
        "QuizMate.Application.Quizzes.DestroyQuizImageHandler",
        "QuizMate.Application.Quizzes.GenerateAiQuizCommand",
        "QuizMate.Application.Quizzes.GenerateAiQuizHandler",
        "QuizMate.Application.Quizzes.GetMyQuizzesHandler",
        "QuizMate.Application.Quizzes.GetMyQuizzesQuery",
        "QuizMate.Application.Quizzes.GetQuizByIdHandler",
        "QuizMate.Application.Quizzes.GetQuizByIdQuery",
        "QuizMate.Application.Quizzes.GetQuizBySlugHandler",
        "QuizMate.Application.Quizzes.GetQuizBySlugQuery",
        "QuizMate.Application.Quizzes.GetQuizzesByCategoryHandler",
        "QuizMate.Application.Quizzes.GetQuizzesByCategoryQuery",
        "QuizMate.Application.Quizzes.GetQuizzesHandler",
        "QuizMate.Application.Quizzes.GetQuizzesQuery",
        "QuizMate.Application.Quizzes.IQuizService",
        "QuizMate.Application.Quizzes.QuizService",
        "QuizMate.Application.Quizzes.UpdateQuizCommand",
        "QuizMate.Application.Quizzes.UpdateQuizHandler",
        "QuizMate.Application.Quizzes.UploadQuizImageCommand",
        "QuizMate.Application.Quizzes.UploadQuizImageHandler",

        // Application: QuizSessions
        "QuizMate.Application.QuizSessions.CreateQuizSessionCommand",
        "QuizMate.Application.QuizSessions.CreateQuizSessionHandler",
        "QuizMate.Application.QuizSessions.EndLiveQuizSessionCommand",
        "QuizMate.Application.QuizSessions.EndLiveQuizSessionHandler",
        "QuizMate.Application.QuizSessions.EndLiveSessionResult",
        "QuizMate.Application.QuizSessions.EndQuizSessionCommand",
        "QuizMate.Application.QuizSessions.EndQuizSessionHandler",
        "QuizMate.Application.QuizSessions.GetHostedQuizSessionsHandler",
        "QuizMate.Application.QuizSessions.GetHostedQuizSessionsQuery",
        "QuizMate.Application.QuizSessions.GetQuizSessionByJoinCodeHandler",
        "QuizMate.Application.QuizSessions.GetQuizSessionByJoinCodeQuery",
        "QuizMate.Application.QuizSessions.GetQuizSessionHandler",
        "QuizMate.Application.QuizSessions.GetQuizSessionQuery",
        "QuizMate.Application.QuizSessions.GetQuizSessionResultsHandler",
        "QuizMate.Application.QuizSessions.GetQuizSessionResultsQuery",
        "QuizMate.Application.QuizSessions.IQuizSessionService",
        "QuizMate.Application.QuizSessions.JoinQuizSessionCommand",
        "QuizMate.Application.QuizSessions.JoinQuizSessionHandler",
        "QuizMate.Application.QuizSessions.JoinSessionResult",
        "QuizMate.Application.QuizSessions.LeaveQuizSessionCommand",
        "QuizMate.Application.QuizSessions.LeaveQuizSessionHandler",
        "QuizMate.Application.QuizSessions.LeaveSessionResult",
        "QuizMate.Application.QuizSessions.NextQuestionCommand",
        "QuizMate.Application.QuizSessions.NextQuestionHandler",
        "QuizMate.Application.QuizSessions.NextQuestionResult",
        "QuizMate.Application.QuizSessions.QuizSessionService",
        "QuizMate.Application.QuizSessions.StartQuizSessionCommand",
        "QuizMate.Application.QuizSessions.StartQuizSessionHandler",
        "QuizMate.Application.QuizSessions.SubmitAnswerResult",
        "QuizMate.Application.QuizSessions.SubmitSessionAnswerCommand",
        "QuizMate.Application.QuizSessions.SubmitSessionAnswerHandler",

        // Application: Results
        "QuizMate.Application.Results.GetAllResultsHandler",
        "QuizMate.Application.Results.GetAllResultsQuery",
        "QuizMate.Application.Results.GetMyResultsHandler",
        "QuizMate.Application.Results.GetMyResultsQuery",
        "QuizMate.Application.Results.GetResultByIdHandler",
        "QuizMate.Application.Results.GetResultByIdQuery",
        "QuizMate.Application.Results.IResultService",
        "QuizMate.Application.Results.ResultService",
        "QuizMate.Application.Results.SubmitResultCommand",
        "QuizMate.Application.Results.SubmitResultHandler",

        // Application: SavedQuizzes
        "QuizMate.Application.SavedQuizzes.GetSavedQuizzesHandler",
        "QuizMate.Application.SavedQuizzes.GetSavedQuizzesQuery",
        "QuizMate.Application.SavedQuizzes.ISavedQuizService",
        "QuizMate.Application.SavedQuizzes.IsQuizSavedHandler",
        "QuizMate.Application.SavedQuizzes.IsQuizSavedQuery",
        "QuizMate.Application.SavedQuizzes.SavedQuizService",
        "QuizMate.Application.SavedQuizzes.ToggleSavedQuizCommand",
        "QuizMate.Application.SavedQuizzes.ToggleSavedQuizHandler",

        // Infrastructure
        "QuizMate.Infrastructure.Repositories.CategoryRepository",
        "QuizMate.Infrastructure.Repositories.QuizRepository",
        "QuizMate.Infrastructure.Repositories.QuizSessionRepository",
        "QuizMate.Infrastructure.Repositories.ResultRepository",
        "QuizMate.Infrastructure.Repositories.SavedQuizRepository",
    ];

    [Fact]
    public void LegacyNamespaces_GetNoNewTypes()
    {
        var offenders = LegacyTypes()
            .Where(name => !NotYetMigrated.Contains(name))
            .Select(name => $"{name} is new code in a legacy namespace; use the feature-folder layout of Quiz Reviews");

        Assert.Empty(offenders);
    }

    [Fact]
    public void NotYetMigratedList_HasNoStaleEntries()
    {
        var legacyTypes = LegacyTypes().ToHashSet();

        var stale = NotYetMigrated.Where(name => !legacyTypes.Contains(name))
            .Select(name => $"{name} has moved; remove it from {nameof(NotYetMigrated)}");

        Assert.Empty(stale);
    }

    private static IEnumerable<string> LegacyTypes() =>
        Assemblies.SelectMany(assembly => assembly.GetTypes())
            .Where(type => !type.IsNested && type.Namespace != null && LegacyNamespaces.Contains(type.Namespace))
            .Where(type => !type.IsDefined(typeof(CompilerGeneratedAttribute), inherit: false) && !type.Name.StartsWith('<'))
            .Where(type => !IsPermanent(type))
            .Select(type => type.FullName!);
}
