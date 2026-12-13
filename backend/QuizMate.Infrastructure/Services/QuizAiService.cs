using System.Globalization;
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Options;
using QuizMate.Application.Interfaces;
using QuizMate.Contracts.QuizGeneration.Requests;
using QuizMate.Contracts.QuizGeneration.Responses;
using QuizMate.Domain.Enums;
using QuizMate.Infrastructure.Settings;

namespace QuizMate.Infrastructure.Services
{
    public class QuizAiService : IQuizAiService
    {
        private static readonly JsonSerializerOptions JsonOptions = new()
        {
            PropertyNameCaseInsensitive = true,
        };

        private readonly HttpClient _httpClient;
        private readonly ILogger<QuizAiService> _logger;
        private readonly QuizAiServiceSettings _quizAiServiceSettings;

        public QuizAiService(
            HttpClient httpClient,
            IOptions<QuizAiServiceSettings> settings,
            ILogger<QuizAiService> logger)
        {
            _httpClient = httpClient;
            _logger = logger;
            _quizAiServiceSettings = settings.Value;

            _httpClient.BaseAddress = new Uri(_quizAiServiceSettings.BaseUrl);
            _httpClient.Timeout = TimeSpan.FromSeconds(_quizAiServiceSettings.TimeoutSeconds);
        }

        public async Task<GeneratedQuizDraftResponse> GenerateQuizAsync(
            GenerateQuizRequest request, QuizGenerationContext context,
            CancellationToken cancellationToken = default)
        {
            try
            {
                var payload = new
                {
                    title = request.Title,
                    difficulty = request.Difficulty,
                    education_stage = context.EducationStage,
                    curriculum_id = context.CurriculumId.ToString(CultureInfo.InvariantCulture),
                    curriculum_name = context.CurriculumName,
                    grade_id = context.GradeId.ToString(CultureInfo.InvariantCulture),
                    grade_name = context.GradeName,
                    subject_name = context.SubjectName,
                    topic_name = context.TopicName,
                    subject_id = request.SubjectId.ToString(CultureInfo.InvariantCulture),
                    topic_id = request.TopicId?.ToString(CultureInfo.InvariantCulture),
                    num_questions = request.NumQuestions,
                    include_explanations = request.IncludeExplanations,
                };

                using var content = new StringContent(
                    JsonSerializer.Serialize(payload),
                    Encoding.UTF8,
                    "application/json");

                _logger.LogInformation(
                    "Sending request to AI service for subject {SubjectId} ({NumQuestions} questions)",
                    request.SubjectId,
                    request.NumQuestions);

                using var response = await _httpClient.PostAsync("/api/quiz", content, cancellationToken);
                if (!response.IsSuccessStatusCode)
                {
                    _logger.LogWarning("Quiz generation upstream status {StatusCode}", response.StatusCode);
                    throw new QuizGenerationException(response.StatusCode is System.Net.HttpStatusCode.GatewayTimeout
                        or System.Net.HttpStatusCode.RequestTimeout);
                }

                var responseString = await response.Content.ReadAsStringAsync(cancellationToken);
                var aiResponse = JsonSerializer.Deserialize<AiQuizResponse>(responseString, JsonOptions);
                if (aiResponse?.Questions == null || aiResponse.Questions.Count != request.NumQuestions
                    || string.IsNullOrWhiteSpace(aiResponse.Title)
                    || !Enum.GetNames<QuizDifficulty>().Contains(aiResponse.Difficulty)
                    || aiResponse.Questions.Any(q => !IsUsable(q, request.IncludeExplanations)))
                {
                    throw new QuizGenerationException();
                }

                return new GeneratedQuizDraftResponse(
                    aiResponse.Title,
                    aiResponse.Description,
                    context.EducationStage,
                    request.SubjectId,
                    request.TopicId,
                    aiResponse.Difficulty,
                    aiResponse.TimeMinutes,
                    aiResponse.PassingScore,
                    true,
                    [],
                    aiResponse.Questions.Select(question => new GeneratedQuizQuestionResponse(
                        question.Text,
                        question.QuestionType,
                        question.CognitiveLevel,
                        question.Points,
                        question.ImageUrl,
                        request.IncludeExplanations ? question.Explanation : null,
                        question.Answers.Select(answer => new GeneratedQuizAnswerResponse(
                            answer.Text, answer.IsCorrect, request.IncludeExplanations ? answer.Explanation : null)).ToList())).ToList());
            }
            catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
            {
                throw;
            }
            catch (OperationCanceledException)
            {
                throw new QuizGenerationException(timedOut: true);
            }
            catch (Exception ex) when (ex is not QuizGenerationException)
            {
                _logger.LogWarning("AI quiz generation failed with {ErrorType}", ex.GetType().Name);
                throw new QuizGenerationException();
            }
        }

        private static bool IsUsable(AiQuestion? question, bool requireExplanation)
        {
            if (question?.Answers is not { Count: >= 2 } answers
                || string.IsNullOrWhiteSpace(question.Text) || question.Points <= 0
                || !Enum.GetNames<CognitiveLevel>().Contains(question.CognitiveLevel)
                || answers.Any(a => a == null || string.IsNullOrWhiteSpace(a.Text))
                || (requireExplanation && string.IsNullOrWhiteSpace(question.Explanation)
                    && !answers.Any(a => !string.IsNullOrWhiteSpace(a.Explanation))))
            {
                return false;
            }

            var correct = answers.Count(a => a.IsCorrect);
            return question.QuestionType switch
            {
                nameof(QuestionType.SingleChoice) => correct == 1,
                nameof(QuestionType.MultipleChoice) => correct >= 1,
                nameof(QuestionType.TrueFalse) => answers.Count == 2 && correct == 1,
                _ => false,
            };
        }
    }
}
