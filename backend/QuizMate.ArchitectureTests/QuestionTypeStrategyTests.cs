using System.Reflection;
using QuizMate.Application.Quizzes.Preparation;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Quizzes.Validation;
using QuizMate.Domain.Results.Grading;

namespace QuizMate.ArchitectureTests;

/// <summary>Keeps the per-question-type strategy registries complete: every strategy class is registered once.</summary>
public sealed class QuestionTypeStrategyTests
{
    private static readonly Assembly Domain = typeof(QuestionType).Assembly;
    private static readonly Assembly Application = typeof(QuizMate.Application.DependencyInjection).Assembly;

    [Fact]
    public void EveryQuestionType_HasARegisteredValidator()
    {
        var missing = Enum.GetValues<QuestionType>()
            .Where(type => QuestionValidatorFactory.Find(type) is null)
            .ToList();

        Assert.Empty(missing);
    }

    [Fact]
    public void EveryQuestionType_HasARegisteredGrader()
    {
        var missing = Enum.GetValues<QuestionType>()
            .Where(type => QuestionGraderFactory.Find(type) is null)
            .ToList();

        Assert.Empty(missing);
    }

    [Fact]
    public void AllQuestionValidators_AreRegisteredInFactory() =>
        Assert.Empty(FindUnregistered<IQuestionValidator>(Domain
            , validator => validator.SupportedTypes
            , QuestionValidatorFactory.Find));

    [Fact]
    public void AllQuestionGraders_AreRegisteredInFactory() =>
        Assert.Empty(FindUnregistered<IQuestionGrader>(Domain
            , grader => grader.SupportedTypes
            , QuestionGraderFactory.Find));

    // Preparers are optional per type, so only check that each one is registered.
    [Fact]
    public void AllTakeQuizQuestionPreparers_AreRegisteredInFactory() =>
        Assert.Empty(FindUnregistered<ITakeQuizQuestionPreparer>(Application
            , preparer => preparer.SupportedTypes
            , TakeQuizQuestionPreparerFactory.Find));

    private static List<string> FindUnregistered<TStrategy>(Assembly assembly
        , Func<TStrategy, IReadOnlyCollection<QuestionType>> supportedTypes
        , Func<QuestionType, TStrategy?> find)
        where TStrategy : class
    {
        var implementations = assembly.GetTypes()
            .Where(type => type is { IsClass: true, IsAbstract: false }
                && typeof(TStrategy).IsAssignableFrom(type));

        var unregistered = new List<string>();
        foreach (var implementation in implementations)
        {
            var instance = (TStrategy)Activator.CreateInstance(implementation)!;
            foreach (var type in supportedTypes(instance))
            {
                if (find(type)?.GetType() != implementation)
                {
                    unregistered.Add($"{implementation.Name} ({type})");
                }
            }
        }

        return unregistered;
    }
}
