using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Nodes;
using QuizMate.Contracts.Quizzes.Requests;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Contracts.Results.Requests;
using QuizMate.Contracts.Results.Responses;
using QuizMate.IntegrationTests.Infrastructure;

namespace QuizMate.IntegrationTests.Tests;

/// <summary>
/// Each V2 question type end to end: the author creates it, the taker reads the take view, submits, and reads the graded
/// result. Grading runs on the server against the published copy, so the taker only ever sends ids and text.
/// </summary>
[Collection(ApiCollection.Name)]
public sealed class QuestionTypeGradingTests(QuizMateApiFactory api)
{
    #region Helpers

    private static readonly JsonSerializerOptions WebJson = new(JsonSerializerDefaults.Web);

    private const string PartialCredit = """{"allowPartialCredit":true}""";

    /// <summary>The column is <c>jsonb</c>, which PostgreSQL stores normalized, so whitespace in the JSON can change.</summary>
    private static void AssertSameJson(string expected, string? actual) =>
        Assert.True(JsonNode.DeepEquals(JsonNode.Parse(expected), JsonNode.Parse(actual ?? "null")),
            $"Expected JSON {expected} but got {actual}.");

    private sealed record PublishedQuiz(QuizResponse Quiz, List<QuestionResponse> Questions)
    {
        public QuestionResponse Question => Assert.Single(Questions);
    }

    private static CreateAnswerRequest Option(string text, bool isCorrect = false, string? matchText = null, int? orderIndex = null) => new()
    {
        Text = text,
        IsCorrect = isCorrect,
        MatchText = matchText,
        OrderIndex = orderIndex,
        Explanation = $"Why {text}",
    };

    private static CreateQuestionRequest Question(string type, int points, string? gradingConfig, params CreateAnswerRequest[] answers) => new()
    {
        Text = $"{type} question?",
        QuestionType = type,
        Points = points,
        Explanation = $"{type} explanation",
        GradingConfig = gradingConfig,
        Answers = [.. answers],
    };

    private static CreateQuestionRequest SingleChoice(int points = 2) =>
        Question("SingleChoice", points, null, Option("Paris", isCorrect: true), Option("Lyon"), Option("Nice"));

    private static CreateQuestionRequest TrueFalse(int points = 2) =>
        Question("TrueFalse", points, null, Option("True", isCorrect: true), Option("False"));

    /// <summary>"2" and "3" are correct, "4" is not.</summary>
    private static CreateQuestionRequest MultipleChoice(int points = 4, string? gradingConfig = null) =>
        Question("MultipleChoice", points, gradingConfig, Option("2", isCorrect: true), Option("3", isCorrect: true), Option("4"));

    /// <summary>Two accepted answers.</summary>
    private static CreateQuestionRequest FillInTheBlank(int points = 2, string? gradingConfig = null) =>
        Question("FillInTheBlank", points, gradingConfig, Option("Hanoi", isCorrect: true), Option("Ha Noi", isCorrect: true));

    /// <summary>The right-hand items sort (Meow, Moo, Woof) differently from the left-hand items (Dog, Cat, Cow).</summary>
    private static CreateQuestionRequest Matching(int points = 3, string? gradingConfig = null) =>
        Question("Matching", points, gradingConfig,
            Option("Dog", matchText: "Woof"), Option("Cat", matchText: "Meow"), Option("Cow", matchText: "Moo"));

    /// <summary>Authored out of order, so the take view's item order differs from the solution.</summary>
    private static CreateQuestionRequest Ordering(int points = 3, string? gradingConfig = null) =>
        Question("Ordering", points, gradingConfig,
            Option("Third", orderIndex: 2), Option("First", orderIndex: 0), Option("Second", orderIndex: 1));

    private static JsonObject QuizRequestJson(IEnumerable<CreateQuestionRequest> questions)
    {
        var request = JsonSerializer.SerializeToNode(TestApi.QuizRequest(questionCount: 1))!.AsObject();
        request["questions"] = JsonSerializer.SerializeToNode(questions.ToList(), WebJson);
        return request;
    }

    private async Task<HttpResponseMessage> PostQuizAsync(TestUser owner, params CreateQuestionRequest[] questions) =>
        await api.Client(owner).PostAsJsonAsync("/api/quizzes", QuizRequestJson(questions));

    private async Task<PublishedQuiz> CreateQuizAsync(params CreateQuestionRequest[] questions)
    {
        var owner = await api.CreateUserAsync("author");
        var quizId = await (await PostQuizAsync(owner, questions)).ShouldHaveStatus<int>(HttpStatusCode.Created);
        var quiz = await api.Client(owner).GetAsync<QuizResponse>($"/api/quizzes/{quizId}/draft");
        Assert.NotNull(quiz.PublishedId);
        return new PublishedQuiz(quiz, await api.GetPublishedQuestionsAsync(quiz));
    }

    private static AnswerResponse Answer(QuestionResponse question, string text) =>
        question.Answers.Single(answer => answer.Text == text);

    private static int AnswerId(QuestionResponse question, string text) => Answer(question, text).Id;

    private async Task<HttpResponseMessage> PostResultAsync(TestUser taker, PublishedQuiz quiz, params SubmitResultAnswerRequest[] answers) =>
        await api.Client(taker).PostAsJsonAsync("/api/results", new SubmitResultRequest
        {
            QuizId = quiz.Quiz.Id,
            TimeTaken = 30,
            ResultAnswers = [.. answers],
        });

    private async Task<ResultResponse> SubmitAsync(TestUser taker, PublishedQuiz quiz, params SubmitResultAnswerRequest[] answers)
    {
        var resultId = await (await PostResultAsync(taker, quiz, answers)).ShouldHaveStatus<int>(HttpStatusCode.Created);
        return await api.Client(taker).GetAsync<ResultResponse>($"/api/results/{resultId}");
    }

    /// <summary>A one-question result: the totals follow the single graded answer.</summary>
    private static ResultAnswerResponse AssertGraded(ResultResponse result, QuestionResponse question, bool isCorrect, decimal earnedPoints)
    {
        Assert.True(result.AnswersRevealed);
        Assert.Equal(earnedPoints, result.Score);
        Assert.Equal(question.Points, result.MaxScore);
        Assert.Equal(isCorrect ? 1 : 0, result.CorrectAnswersCount);
        Assert.Equal(isCorrect ? 0 : 1, result.IncorrectAnswersCount);
        Assert.Equal(0, result.UnansweredCount);

        var answer = Assert.Single(result.ResultAnswers);
        Assert.Equal(question.Id, answer.QuestionId);
        Assert.Equal(isCorrect, answer.IsCorrect);
        Assert.Equal(earnedPoints, answer.EarnedPoints);
        return answer;
    }

    private static JsonNode Payload(ResultAnswerResponse answer) => JsonNode.Parse(answer.SubmittedPayload)!;

    private static List<int> Ints(JsonNode node) => node.AsArray().Select(item => item!.GetValue<int>()).ToList();

    private static SubmitResultAnswerRequest Choose(QuestionResponse question, string text) =>
        new() { QuestionId = question.Id, AnswerId = AnswerId(question, text) };

    private static SubmitResultAnswerRequest Pick(QuestionResponse question, params string[] texts) =>
        new() { QuestionId = question.Id, SelectedAnswerIds = texts.Select(text => AnswerId(question, text)).ToList() };

    private static SubmitResultAnswerRequest Fill(QuestionResponse question, string? text) =>
        new() { QuestionId = question.Id, TextAnswer = text };

    private static SubmitResultAnswerRequest Match(QuestionResponse question, params (string Left, string Right)[] pairs) =>
        new()
        {
            QuestionId = question.Id,
            MatchingPairs = pairs.Select(pair => new MatchingPairRequest
            {
                AnswerId = AnswerId(question, pair.Left),
                MatchedText = pair.Right,
            }).ToList(),
        };

    private static SubmitResultAnswerRequest Order(QuestionResponse question, params string[] texts) =>
        new() { QuestionId = question.Id, OrderedAnswerIds = texts.Select(text => AnswerId(question, text)).ToList() };

    #endregion

    #region Happy cases

    [Fact]
    public async Task Submit_SingleChoice_GradesTheChosenAnswer()
    {
        var quiz = await CreateQuizAsync(SingleChoice(points: 2));
        var question = quiz.Question;
        var taker = await api.CreateUserAsync();

        var right = await SubmitAsync(taker, quiz, Choose(question, "Paris"));
        var wrong = await SubmitAsync(taker, quiz, Choose(question, "Lyon"));

        var rightAnswer = AssertGraded(right, question, isCorrect: true, earnedPoints: 2m);
        Assert.Equal(AnswerId(question, "Paris"), rightAnswer.AnswerId);
        Assert.Equal(AnswerId(question, "Paris"), Payload(rightAnswer)["selectedAnswerId"]!.GetValue<int>());
        Assert.True(right.IsPassed);

        var wrongAnswer = AssertGraded(wrong, question, isCorrect: false, earnedPoints: 0m);
        Assert.Equal(AnswerId(question, "Lyon"), wrongAnswer.AnswerId);
        Assert.False(wrong.IsPassed);
    }

    [Fact]
    public async Task Submit_SingleChoice_OneSelectedAnswerIdCountsAsTheChoice()
    {
        var quiz = await CreateQuizAsync(SingleChoice(points: 2));
        var question = quiz.Question;

        var result = await SubmitAsync(await api.CreateUserAsync(), quiz, Pick(question, "Paris"));

        var answer = AssertGraded(result, question, isCorrect: true, earnedPoints: 2m);
        Assert.Equal(AnswerId(question, "Paris"), answer.AnswerId);
    }

    [Fact]
    public async Task Submit_TrueFalse_GradesTheChosenAnswer()
    {
        var quiz = await CreateQuizAsync(TrueFalse(points: 2));
        var question = quiz.Question;
        var taker = await api.CreateUserAsync();

        var right = await SubmitAsync(taker, quiz, Choose(question, "True"));
        var wrong = await SubmitAsync(taker, quiz, Choose(question, "False"));

        AssertGraded(right, question, isCorrect: true, earnedPoints: 2m);
        AssertGraded(wrong, question, isCorrect: false, earnedPoints: 0m);
    }

    [Fact]
    public async Task Submit_MultipleChoice_ExactSetOfCorrectAnswers_EarnsFullPoints()
    {
        var quiz = await CreateQuizAsync(MultipleChoice(points: 4));
        var question = quiz.Question;

        // Order and duplicates do not matter; the set does.
        var result = await SubmitAsync(await api.CreateUserAsync(), quiz, Pick(question, "3", "2", "3"));

        var answer = AssertGraded(result, question, isCorrect: true, earnedPoints: 4m);
        Assert.Null(answer.AnswerId);
        Assert.Equal(new[] { AnswerId(question, "3"), AnswerId(question, "2") }, Ints(Payload(answer)["selectedAnswerIds"]!));
    }

    [Theory]
    [InlineData("2")]           // a correct answer missing
    [InlineData("2", "3", "4")] // a wrong answer added
    [InlineData("4")]           // only the wrong answer
    public async Task Submit_MultipleChoice_WithoutPartialCredit_IsAllOrNothing(params string[] selected)
    {
        var quiz = await CreateQuizAsync(MultipleChoice(points: 4));
        var question = quiz.Question;

        var result = await SubmitAsync(await api.CreateUserAsync(), quiz, Pick(question, selected));

        AssertGraded(result, question, isCorrect: false, earnedPoints: 0m);
    }

    [Theory]
    [InlineData(2, "2")]           // 1 of 2 correct picked: 1/2 of 4 points
    [InlineData(2, "2", "3", "4")] // (2 correct - 1 wrong) / 2 correct
    [InlineData(0, "2", "4")]      // (1 correct - 1 wrong) / 2 correct
    [InlineData(0, "4")]           // a negative share floors at 0
    public async Task Submit_MultipleChoice_WithPartialCredit_EarnsTheNetShareOfCorrectAnswers(int expectedPoints, params string[] selected)
    {
        var quiz = await CreateQuizAsync(MultipleChoice(points: 4, gradingConfig: PartialCredit));
        var question = quiz.Question;
        AssertSameJson(PartialCredit, question.GradingConfig);

        var result = await SubmitAsync(await api.CreateUserAsync(), quiz, Pick(question, selected));

        // Partial credit adds points but the answer is still not correct.
        AssertGraded(result, question, isCorrect: false, earnedPoints: expectedPoints);
    }

    [Fact]
    public async Task Submit_MultipleChoice_WithPartialCredit_ExactSetIsCorrect()
    {
        var quiz = await CreateQuizAsync(MultipleChoice(points: 4, gradingConfig: PartialCredit));

        var result = await SubmitAsync(await api.CreateUserAsync(), quiz, Pick(quiz.Question, "2", "3"));

        AssertGraded(result, quiz.Question, isCorrect: true, earnedPoints: 4m);
    }

    [Theory]
    [InlineData(null, "Hanoi", true)]
    [InlineData(null, "Ha Noi", true)]      // any accepted answer
    [InlineData(null, "  hanoi  ", true)]   // case and outer whitespace are ignored by default
    [InlineData(null, "HA NOI", true)]
    [InlineData(null, "Saigon", false)]
    [InlineData(null, "Hanoi.", false)]
    [InlineData(null, "", false)]
    [InlineData(null, null, false)]
    [InlineData("""{"caseSensitive":true}""", "hanoi", false)]
    [InlineData("""{"caseSensitive":true}""", " Hanoi ", true)] // still trims
    [InlineData("""{"trimWhitespace":false}""", " Hanoi", false)]
    [InlineData("""{"trimWhitespace":false}""", "hanoi", true)] // still ignores case
    public async Task Submit_FillInTheBlank_ComparesTextByGradingConfig(string? gradingConfig, string? text, bool expectedCorrect)
    {
        var quiz = await CreateQuizAsync(FillInTheBlank(points: 2, gradingConfig: gradingConfig));
        var question = quiz.Question;

        var result = await SubmitAsync(await api.CreateUserAsync(), quiz, Fill(question, text));

        var answer = AssertGraded(result, question, expectedCorrect, expectedCorrect ? 2m : 0m);
        Assert.Null(answer.AnswerId);
        // The payload keeps the text as typed.
        Assert.Equal(text ?? string.Empty, Payload(answer)["text"]!.GetValue<string>());
    }

    [Theory]
    [InlineData(null, "Ha   Noi", true)]
    [InlineData("""{"trimWhitespace":false}""", "Ha   Noi", false)]
    public async Task Submit_FillInTheBlank_InternalWhitespace_NormalizedOnlyWhenTrimWhitespaceEnabled(
        string? gradingConfig,
        string text,
        bool expectedCorrect)
    {
        var quiz = await CreateQuizAsync(FillInTheBlank(points: 2, gradingConfig: gradingConfig));
        var question = quiz.Question;

        var result = await SubmitAsync(await api.CreateUserAsync(), quiz, Fill(question, text));

        AssertGraded(result, question, expectedCorrect, expectedCorrect ? 2m : 0m);
    }

    [Theory]
    [InlineData("""{"caseSensitive":true}""", "woof", false)]
    [InlineData("""{"caseSensitive":true}""", "Woof", true)]
    [InlineData("""{"trimWhitespace":false}""", " Woof ", false)]
    [InlineData("""{"trimWhitespace":false}""", "Woof", true)]
    public async Task Submit_Matching_RespectsCaseSensitiveAndTrimWhitespaceConfig(
        string gradingConfig,
        string dogMatchText,
        bool expectedCorrect)
    {
        var quiz = await CreateQuizAsync(Matching(points: 3, gradingConfig: gradingConfig));
        var question = quiz.Question;

        var result = await SubmitAsync(await api.CreateUserAsync(), quiz,
            Match(question, ("Dog", dogMatchText), ("Cat", "Meow"), ("Cow", "Moo")));

        AssertGraded(result, question, expectedCorrect, expectedCorrect ? 3m : 0m);
    }

    [Fact]
    public async Task Submit_Matching_EveryPairMatched_IsCorrect()
    {
        var quiz = await CreateQuizAsync(Matching(points: 3));
        var question = quiz.Question;

        // Matched text is compared ignoring case and outer whitespace.
        var result = await SubmitAsync(await api.CreateUserAsync(), quiz,
            Match(question, ("Cow", "Moo"), ("Dog", "Woof"), ("Cat", " meow ")));

        var answer = AssertGraded(result, question, isCorrect: true, earnedPoints: 3m);
        Assert.Null(answer.AnswerId);
        var pairs = Payload(answer)["pairs"]!.AsArray();
        Assert.Equal(3, pairs.Count);
        Assert.Equal(AnswerId(question, "Cow"), pairs[0]!["answerId"]!.GetValue<int>());
        Assert.Equal("Moo", pairs[0]!["matchedText"]!.GetValue<string>());
    }

    [Fact]
    public async Task Submit_Matching_WithoutPartialCredit_IsAllOrNothing()
    {
        var quiz = await CreateQuizAsync(Matching(points: 3));
        var question = quiz.Question;
        var taker = await api.CreateUserAsync();

        var allWrong = await SubmitAsync(taker, quiz, Match(question, ("Dog", "Meow"), ("Cat", "Moo"), ("Cow", "Woof")));
        var oneWrong = await SubmitAsync(taker, quiz, Match(question, ("Dog", "Woof"), ("Cat", "Moo"), ("Cow", "Meow")));
        var oneMissing = await SubmitAsync(taker, quiz, Match(question, ("Dog", "Woof"), ("Cat", "Meow")));

        AssertGraded(allWrong, question, isCorrect: false, earnedPoints: 0m);
        AssertGraded(oneWrong, question, isCorrect: false, earnedPoints: 0m);
        AssertGraded(oneMissing, question, isCorrect: false, earnedPoints: 0m);
    }

    [Fact]
    public async Task Submit_Matching_WithPartialCredit_EarnsTheShareOfMatchedPairs()
    {
        var quiz = await CreateQuizAsync(Matching(points: 3, gradingConfig: PartialCredit));
        var question = quiz.Question;
        var taker = await api.CreateUserAsync();

        // A pair left out counts as unmatched: 2 of 3 pairs.
        var twoOfThree = await SubmitAsync(taker, quiz, Match(question, ("Dog", "Woof"), ("Cat", "Meow")));
        var oneOfThree = await SubmitAsync(taker, quiz, Match(question, ("Dog", "Woof"), ("Cat", "Moo"), ("Cow", "Meow")));

        AssertGraded(twoOfThree, question, isCorrect: false, earnedPoints: 2m);
        AssertGraded(oneOfThree, question, isCorrect: false, earnedPoints: 1m);
    }

    [Fact]
    public async Task Submit_Ordering_ItemsInOrderIndexSequence_IsCorrect()
    {
        var quiz = await CreateQuizAsync(Ordering(points: 3));
        var question = quiz.Question;
        var taker = await api.CreateUserAsync();

        var right = await SubmitAsync(taker, quiz, Order(question, "First", "Second", "Third"));
        // Reversed keeps "Second" in place, which earns nothing without partial credit.
        var reversed = await SubmitAsync(taker, quiz, Order(question, "Third", "Second", "First"));
        // The authoring order is not the solution.
        var authored = await SubmitAsync(taker, quiz, Order(question, "Third", "First", "Second"));

        var answer = AssertGraded(right, question, isCorrect: true, earnedPoints: 3m);
        Assert.Null(answer.AnswerId);
        Assert.Equal(new[] { AnswerId(question, "First"), AnswerId(question, "Second"), AnswerId(question, "Third") },
            Ints(Payload(answer)["orderedAnswerIds"]!));
        AssertGraded(reversed, question, isCorrect: false, earnedPoints: 0m);
        AssertGraded(authored, question, isCorrect: false, earnedPoints: 0m);
    }

    [Fact]
    public async Task Submit_Ordering_WithPartialCredit_EarnsTheShareOfItemsInPlace()
    {
        var quiz = await CreateQuizAsync(Ordering(points: 3, gradingConfig: PartialCredit));
        var question = quiz.Question;
        var taker = await api.CreateUserAsync();

        var oneInPlace = await SubmitAsync(taker, quiz, Order(question, "First", "Third", "Second"));
        var noneInPlace = await SubmitAsync(taker, quiz, Order(question, "Second", "Third", "First"));

        AssertGraded(oneInPlace, question, isCorrect: false, earnedPoints: 1m);
        AssertGraded(noneInPlace, question, isCorrect: false, earnedPoints: 0m);
    }

    [Fact]
    public async Task Submit_EveryQuestionTypeInOneQuiz_TotalsAcrossTypes()
    {
        var quiz = await CreateQuizAsync(
            SingleChoice(points: 1), MultipleChoice(points: 2), TrueFalse(points: 1),
            FillInTheBlank(points: 2), Matching(points: 3), Ordering(points: 3));
        var q = quiz.Questions;
        Assert.Equal(new[] { "SingleChoice", "MultipleChoice", "TrueFalse", "FillInTheBlank", "Matching", "Ordering" },
            q.Select(question => question.QuestionType));
        var taker = await api.CreateUserAsync();

        // The take view offers the same published question ids the taker submits.
        var take = await api.Client(taker).GetAsync<TakeQuizResponse>($"/api/quizzes/{quiz.Quiz.Id}");
        Assert.Equal(q.Select(question => question.Id), take.Questions.Select(question => question.Id));

        var allRight = await SubmitAsync(taker, quiz,
            Choose(q[0], "Paris"),
            Pick(q[1], "2", "3"),
            Choose(q[2], "True"),
            Fill(q[3], "ha noi"),
            Match(q[4], ("Dog", "Woof"), ("Cat", "Meow"), ("Cow", "Moo")),
            Order(q[5], "First", "Second", "Third"));
        // Right on the first three, wrong on Fill in the blank and Matching, Ordering left unanswered.
        var mixed = await SubmitAsync(taker, quiz,
            Choose(q[0], "Paris"),
            Pick(q[1], "2", "3"),
            Choose(q[2], "True"),
            Fill(q[3], "Hue"),
            Match(q[4], ("Dog", "Meow"), ("Cat", "Woof"), ("Cow", "Moo")));

        Assert.Equal(12m, allRight.MaxScore);
        Assert.Equal(12m, allRight.Score);
        Assert.Equal(6, allRight.CorrectAnswersCount);
        Assert.Equal(0, allRight.IncorrectAnswersCount);
        Assert.Equal(0, allRight.UnansweredCount);
        Assert.True(allRight.IsPassed);
        Assert.All(allRight.ResultAnswers, answer => Assert.True(answer.IsCorrect));
        Assert.Equal(12m, allRight.ResultAnswers.Sum(answer => answer.EarnedPoints));

        Assert.Equal(12m, mixed.MaxScore);
        Assert.Equal(4m, mixed.Score);
        Assert.Equal(3, mixed.CorrectAnswersCount);
        Assert.Equal(2, mixed.IncorrectAnswersCount);
        Assert.Equal(1, mixed.UnansweredCount);
        Assert.False(mixed.IsPassed); // 4/12 is under the 50% passing score
        var byQuestion = mixed.ResultAnswers.ToDictionary(answer => answer.QuestionId);
        Assert.Equal(5, byQuestion.Count);
        Assert.True(byQuestion[q[1].Id].IsCorrect);
        Assert.Equal(2m, byQuestion[q[1].Id].EarnedPoints);
        Assert.False(byQuestion[q[3].Id].IsCorrect);
        Assert.Equal(0m, byQuestion[q[3].Id].EarnedPoints);
        Assert.False(byQuestion[q[4].Id].IsCorrect);
        Assert.Equal(0m, byQuestion[q[4].Id].EarnedPoints);
        Assert.False(byQuestion.ContainsKey(q[5].Id));
    }

    [Fact]
    public async Task TakeView_EveryQuestionType_HidesSolutions()
    {
        var quiz = await CreateQuizAsync(
            SingleChoice(), MultipleChoice(), TrueFalse(), Matching(), Ordering());

        // Read as JSON: the solutions must be absent from the payload, not only from the type.
        var body = await api.Client().GetJsonAsync($"/api/quizzes/{quiz.Quiz.Id}");

        var questions = body["questions"]!.AsArray();
        Assert.Equal(5, questions.Count);
        foreach (var item in questions)
        {
            var question = item!.AsObject();
            Assert.False(question.ContainsKey("explanation"));
            Assert.False(question.ContainsKey("gradingConfig"));
            var answers = question["answers"]!.AsArray();
            Assert.NotEmpty(answers);
            foreach (var option in answers)
            {
                var answer = option!.AsObject();
                Assert.Equal(new[] { "id", "text" }, answer.Select(property => property.Key).Order());
            }
        }
    }

    [Fact]
    public async Task TakeView_Matching_OffersRightHandItemsApartFromTheirPairs()
    {
        var quiz = await CreateQuizAsync(Matching());
        var published = quiz.Question;

        var take = await api.Client().GetAsync<TakeQuizResponse>($"/api/quizzes/{quiz.Quiz.Id}");

        var question = Assert.Single(take.Questions);
        Assert.Equal("Matching", question.QuestionType);
        Assert.Equal(published.Id, question.Id);
        // The left-hand items keep their ids so the taker can pair them; the right-hand items come as a separate list.
        Assert.Equal(published.Answers.Select(answer => (answer.Id, answer.Text)),
            question.Answers.Select(answer => (answer.Id, answer.Text)));
        Assert.Equal(new[] { "Meow", "Moo", "Woof" }, question.MatchOptions.Order());
    }

    [Fact]
    public async Task TakeView_Ordering_AuthoredInOrder_ShufflesItemsTheSameWayOnReload()
    {
        // With eight items a shuffle leaves the authored order in place once in 40,320 runs.
        var items = Enumerable.Range(0, 8).Select(index => Option($"Step {index}", orderIndex: index)).ToArray();
        var quiz = await CreateQuizAsync(Question("Ordering", 3, null, items));
        var taker = await api.CreateUserAsync("taker");
        var client = api.Client(taker);

        var first = Assert.Single((await client.GetAsync<TakeQuizResponse>($"/api/quizzes/{quiz.Quiz.Id}")).Questions);
        var reload = Assert.Single((await client.GetAsync<TakeQuizResponse>($"/api/quizzes/{quiz.Quiz.Id}")).Questions);

        var authored = items.Select(item => item.Text).ToList();
        var shown = first.Answers.Select(answer => answer.Text).ToList();
        Assert.NotEqual(authored, shown);
        Assert.Equal(authored.Order(), shown.Order());
        Assert.Equal(shown, reload.Answers.Select(answer => answer.Text));
    }

    [Fact]
    public async Task TakeView_Matching_AuthoredInOrder_ShufflesRightHandItems()
    {
        // The right-hand items are authored in the same order as their left-hand pairs and in alphabetical order.
        var pairs = Enumerable.Range(0, 8).Select(index => Option($"Left {index}", matchText: $"Right {index}")).ToArray();
        var quiz = await CreateQuizAsync(Question("Matching", 3, null, pairs));

        var question = Assert.Single((await api.Client().GetAsync<TakeQuizResponse>($"/api/quizzes/{quiz.Quiz.Id}")).Questions);

        var authored = pairs.Select(pair => pair.MatchText!).ToList();
        Assert.NotEqual(authored, question.MatchOptions);
        Assert.Equal(authored, question.MatchOptions.Order());
    }

    [Fact]
    public async Task TakeView_Ordering_OffersEveryItemWithoutItsPosition()
    {
        var quiz = await CreateQuizAsync(Ordering());
        var published = quiz.Question;

        var take = await api.Client().GetAsync<TakeQuizResponse>($"/api/quizzes/{quiz.Quiz.Id}");

        var question = Assert.Single(take.Questions);
        Assert.Equal("Ordering", question.QuestionType);
        Assert.Empty(question.MatchOptions);
        Assert.Equal(published.Answers.Select(answer => answer.Id).Order(), question.Answers.Select(answer => answer.Id).Order());
        Assert.Equal(new[] { "First", "Second", "Third" }, question.Answers.Select(answer => answer.Text).Order());
    }

    [Fact]
    public async Task TakeView_ChoiceQuestions_OfferNoMatchOptions()
    {
        var quiz = await CreateQuizAsync(SingleChoice(), MultipleChoice(), TrueFalse());

        var take = await api.Client().GetAsync<TakeQuizResponse>($"/api/quizzes/{quiz.Quiz.Id}");

        Assert.Equal(3, take.Questions.Count);
        Assert.All(take.Questions, question => Assert.Empty(question.MatchOptions));
    }

    [Fact]
    public async Task TakeView_FillInTheBlank_HidesAcceptedAnswers()
    {
        var quiz = await CreateQuizAsync(FillInTheBlank());

        var take = await api.Client().GetAsync<TakeQuizResponse>($"/api/quizzes/{quiz.Quiz.Id}");

        var question = Assert.Single(take.Questions);
        Assert.Empty(question.Answers);
    }

    #endregion

    #region Failure cases

    [Fact]
    public async Task Submit_SingleChoice_WithoutAnAnswerId_ReturnsBadRequest()
    {
        var quiz = await CreateQuizAsync(SingleChoice());

        var response = await PostResultAsync(await api.CreateUserAsync(), quiz, Pick(quiz.Question, "Paris", "Lyon"));

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Submit_MultipleChoice_AnswerFromAnotherQuestion_ReturnsBadRequest()
    {
        var quiz = await CreateQuizAsync(MultipleChoice(), SingleChoice());
        var request = Pick(quiz.Questions[0], "2");
        request.SelectedAnswerIds!.Add(AnswerId(quiz.Questions[1], "Paris"));

        var response = await PostResultAsync(await api.CreateUserAsync(), quiz, request);

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Submit_Matching_LeftItemPairedTwice_ReturnsBadRequest()
    {
        var quiz = await CreateQuizAsync(Matching());

        var response = await PostResultAsync(await api.CreateUserAsync(), quiz,
            Match(quiz.Question, ("Dog", "Woof"), ("Dog", "Meow"), ("Cow", "Moo")));

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Theory]
    [InlineData("First", "Second")]                  // an item missing
    [InlineData("First", "Second", "Second")]        // an item repeated
    [InlineData("First", "Second", "Third", "Third")] // too many items
    public async Task Submit_Ordering_NotEveryItemExactlyOnce_ReturnsBadRequest(params string[] order)
    {
        var quiz = await CreateQuizAsync(Ordering());

        var response = await PostResultAsync(await api.CreateUserAsync(), quiz, Order(quiz.Question, order));

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    #endregion

    #region Validation cases

    public static TheoryData<string, string> InvalidQuestions => new()
    {
        { "single choice with two correct answers", "exactly one correct answer" },
        { "multiple choice with no correct answer", "at least one correct answer" },
        { "multiple choice with one answer", "at least 2 answers" },
        { "true false with three answers", "exactly 2 answers" },
        { "fill in the blank with no accepted answer", "at least one accepted answer as correct" },
        { "matching pair without match text", "both left text and match text" },
        { "matching with one pair", "at least 2 pairs" },
        { "ordering item without order index", "unique orderIndex values from 0 to 2" },
        { "ordering with a repeated order index", "unique orderIndex values from 0 to 2" },
        { "ordering not starting at zero", "unique orderIndex values from 0 to 2" },
        { "unknown question type", "A question type must be one of" },
    };

    private static CreateQuestionRequest Invalid(string rule)
    {
        switch (rule)
        {
            case "single choice with two correct answers":
                return Question("SingleChoice", 1, null, Option("A", isCorrect: true), Option("B", isCorrect: true));
            case "multiple choice with no correct answer":
                return Question("MultipleChoice", 1, null, Option("A"), Option("B"), Option("C"));
            case "multiple choice with one answer":
                return Question("MultipleChoice", 1, null, Option("A", isCorrect: true));
            case "true false with three answers":
                return Question("TrueFalse", 1, null, Option("True", isCorrect: true), Option("False"), Option("Maybe"));
            case "fill in the blank with no accepted answer":
                return Question("FillInTheBlank", 1, null, Option("Hanoi"));
            case "matching pair without match text":
                return Question("Matching", 1, null, Option("Dog", matchText: "Woof"), Option("Cat", matchText: "  "));
            case "matching with one pair":
                return Question("Matching", 1, null, Option("Dog", matchText: "Woof"));
            case "ordering item without order index":
                return Question("Ordering", 1, null, Option("A", orderIndex: 0), Option("B", orderIndex: 1), Option("C"));
            case "ordering with a repeated order index":
                return Question("Ordering", 1, null, Option("A", orderIndex: 0), Option("B", orderIndex: 1), Option("C", orderIndex: 1));
            case "ordering not starting at zero":
                return Question("Ordering", 1, null, Option("A", orderIndex: 1), Option("B", orderIndex: 2), Option("C", orderIndex: 3));
            case "unknown question type":
                return Question("Essay", 1, null, Option("A", isCorrect: true), Option("B"));
            default:
                throw new ArgumentOutOfRangeException(nameof(rule), rule, null);
        }
    }

    [Theory]
    [MemberData(nameof(InvalidQuestions))]
    public async Task Create_InvalidQuestionDefinition_ReturnsBadRequest(string rule, string expectedMessage)
    {
        var owner = await api.CreateUserAsync("author");

        var response = await PostQuizAsync(owner, Invalid(rule));

        var problem = await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
        Assert.Contains(expectedMessage, problem.ToJsonString());
    }

    [Theory]
    [InlineData("{bad")]
    [InlineData("[1,2]")]
    [InlineData("""{"allowPartialCredit":"yes"}""")]
    public async Task Create_InvalidGradingConfig_ReturnsBadRequest(string gradingConfig)
    {
        var owner = await api.CreateUserAsync("author");

        var response = await PostQuizAsync(owner, FillInTheBlank(points: 2, gradingConfig: gradingConfig));

        await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Create_UnknownQuestionType_ReturnsValidationErrorForTheField()
    {
        var owner = await api.CreateUserAsync("author");

        var response = await PostQuizAsync(owner, Invalid("unknown question type"));

        var problem = await response.ShouldHaveStatus(HttpStatusCode.BadRequest);
        var errors = problem["errors"]?.AsObject();
        Assert.NotNull(errors);
        var questionTypeError = Assert.Single(errors, error => error.Key.EndsWith("QuestionType", StringComparison.OrdinalIgnoreCase));
        Assert.Contains("A question type must be one of", questionTypeError.Value!.ToJsonString());
    }

    [Fact]
    public async Task Create_ValidQuestionOfEveryType_KeepsTheirDefinitions()
    {
        var quiz = await CreateQuizAsync(
            SingleChoice(), MultipleChoice(gradingConfig: PartialCredit), TrueFalse(),
            FillInTheBlank(), Matching(), Ordering());

        var matching = quiz.Questions[4];
        var ordering = quiz.Questions[5];
        AssertSameJson(PartialCredit, quiz.Questions[1].GradingConfig);
        Assert.Equal(new[] { "Woof", "Meow", "Moo" }, matching.Answers.Select(answer => answer.MatchText));
        Assert.Equal(new int?[] { 2, 0, 1 }, ordering.Answers.Select(answer => answer.OrderIndex));
    }

    #endregion
}
