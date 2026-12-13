using System.Net;
using System.Net.Http.Json;
using QuizMate.Contracts.Account.Responses;
using QuizMate.Contracts.Classrooms.Responses;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Domain.Enums;

namespace QuizMate.IntegrationTests.Infrastructure;

internal sealed record V2Baseline(TestUser Admin, TestUser Owner, TestUser OtherTeacher,
    TestUser StudentA, TestUser StudentB, TestUser Outsider, TestUser Parent, TestUser Child,
    int SubjectId, int FullTopicId, int SparseTopicId, int ClassroomId, int GroupA, int GroupB,
    int QuizId, int? PublishedA, int? PublishedB, int ExamId)
{
    public static async Task<V2Baseline> CreateAsync(QuizMateApiFactory api)
    {
        var admin = await api.CreateAdminAsync();
        var owner = await api.CreateUserAsync("owner", PersonaType.Teacher);
        var other = await api.CreateUserAsync("other", PersonaType.Teacher);
        var first = await api.CreateUserAsync("first", PersonaType.Student);
        var second = await api.CreateUserAsync("second", PersonaType.Student);
        var outsider = await api.CreateUserAsync("outside", PersonaType.Student);
        var parent = await api.CreateUserAsync("parent", PersonaType.Parent);
        using var adminClient = api.Client(admin);
        using var teacher = api.Client(owner);
        using var family = api.Client(parent);
        var suffix = Guid.NewGuid().ToString("N")[..10];
        var childPassword = $"P0!a{Guid.NewGuid():N}";
        var managed = await (await family.PostAsJsonAsync("/api/family/children", new
        {
            username = $"child{suffix}",
            displayName = "Fixture child",
            password = childPassword,
        })).ShouldHaveStatus<ManagedChildResponse>(HttpStatusCode.Created);
        var child = await api.LoginAsync(managed.UserName, childPassword);

        var subjectId = await CreateAsync(adminClient, "/api/subjects",
            new { gradeId = TestApi.SeededGradeId, name = $"P0 {suffix}" });
        var full = await CreateAsync(adminClient, "/api/topics", new { subjectId, name = $"Full {suffix}" });
        var sparse = await CreateAsync(adminClient, "/api/topics", new { subjectId, name = $"Sparse {suffix}" });
        for (var i = 1; i <= 4; i++)
        {
            await CreateAsync(teacher, "/api/question-bank", new
            {
                subjectId,
                topicId = i == 4 ? sparse : full,
                questionType = QuestionType.SingleChoice,
                text = $"What is {i} + 1?",
                answers = new[] { Option($"{i + 1}", true), Option($"{i}") },
            });
        }

        var classroomId = await CreateAsync(teacher, "/api/classrooms",
            new { name = $"Room {suffix}", subjectId, requireApproval = false });
        var room = await teacher.GetAsync<ClassroomResponse>($"/api/classrooms/{classroomId}");
        async Task<int> JoinGroupAsync(TestUser student, string name)
        {
            using var client = api.Client(student);
            await (await client.PostAsJsonAsync("/api/classrooms/join", new { room.JoinCode }))
                .ShouldHaveStatus(HttpStatusCode.OK);
            return await CreateAsync(teacher, $"/api/classrooms/{classroomId}/groups",
                new { name, studentIds = new[] { student.Id } });
        }
        var groupA = await JoinGroupAsync(first, "Group A");
        var groupB = await JoinGroupAsync(second, "Group B");

        object Quiz(string version) => new
        {
            title = $"P0 {suffix} {version}",
            subjectId,
            gradeId = TestApi.SeededGradeId,
            curriculumId = TestApi.SeededCurriculumId,
            isPublic = true,
            passingScore = 50,
            timeMinutes = 10,
            questions = new[]
            {
                Question(full, "SingleChoice", "One plus one?", Option("2", true), Option("3")),
                Question(full, "TrueFalse", "Two is even.", Option("True", true), Option("False")),
                Question(full, "MultipleChoice", "Select primes.", Option("2", true), Option("3", true), Option("4")),
                Question(sparse, "FillInTheBlank", "Capital of Vietnam?", Option("Hanoi", true)),
                Question(sparse, "Matching", "Match sounds.", Option("Cat", match: "Meow"), Option("Dog", match: "Woof")),
                Question(sparse, "Ordering", "Sort ascending.", Option("2", order: 1), Option("1", order: 0)),
            },
        };
        var quizId = await CreateAsync(teacher, "/api/quizzes", Quiz("A"));
        var draftUrl = $"/api/quizzes/{quizId}/draft";
        var a = await teacher.GetAsync<QuizResponse>(draftUrl);
        var examId = await CreateAsync(teacher, $"/api/classrooms/{classroomId}/assignments", new
        {
            quizId,
            title = "P0 group exam",
            mode = AssignmentMode.Exam,
            targetType = AssignmentTargetType.Group,
            targetGroupId = groupA,
            dueAt = DateTime.UtcNow.AddDays(1),
            showCorrectAnswersAfterDue = true,
        });
        await (await teacher.PutAsJsonAsync($"/api/quizzes/{quizId}", Quiz("B"))).ShouldHaveStatus(HttpStatusCode.OK);
        var b = await teacher.GetAsync<QuizResponse>(draftUrl);
        return new V2Baseline(admin, owner, other, first, second, outsider, parent, child, subjectId,
            full, sparse, classroomId, groupA, groupB, quizId, a.PublishedId, b.PublishedId, examId);
    }

    private static async Task<int> CreateAsync(HttpClient client, string path, object payload) =>
        await (await client.PostAsJsonAsync(path, payload)).ShouldHaveStatus<int>(HttpStatusCode.Created);

    private static object Option(string text, bool isCorrect = false, string? match = null, int? order = null) =>
        new { text, isCorrect, matchText = match, orderIndex = order };

    private static object Question(int topicId, string questionType, string text, params object[] answers) =>
        new
        {
            topicId, questionType, text, answers, points = 1,
            gradingConfig = questionType == "MultipleChoice" ? """{"allowPartialCredit":true}""" : null,
        };
}
