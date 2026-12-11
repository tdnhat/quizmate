using System.Globalization;
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Options;
using QuizMate.Application.Interfaces;
using QuizMate.Contracts.QuizGeneration.Requests;
using QuizMate.Contracts.QuizGeneration.Responses;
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
            GenerateQuizRequest request,
            CancellationToken cancellationToken = default)
        {
            try
            {
                var payload = new
                {
                    title = request.Title,
                    difficulty = request.Difficulty,
                    education_stage = request.EducationStage.ToString(),
                    subject_id = request.SubjectId.ToString(CultureInfo.InvariantCulture),
                    topic_id = request.TopicId?.ToString(CultureInfo.InvariantCulture),
                    num_questions = request.NumQuestions,
                    include_explanations = request.IncludeExplanations,
                };

                var content = new StringContent(
                    JsonSerializer.Serialize(payload),
                    Encoding.UTF8,
                    "application/json");

                _logger.LogInformation(
                    "Sending request to AI service for subject {SubjectId} ({NumQuestions} questions)",
                    request.SubjectId,
                    request.NumQuestions);

                var response = await _httpClient.PostAsync("/api/quiz", content, cancellationToken);

                var responseString = await response.Content.ReadAsStringAsync(cancellationToken);

                if (!response.IsSuccessStatusCode)
                {
                    _logger.LogError(
                        "AI service returned error: Status {StatusCode}, Content: {Content}",
                        response.StatusCode,
                        responseString);
                    throw new HttpRequestException($"AI service error: {response.StatusCode}. Response: {responseString}");
                }

                var aiResponse = JsonSerializer.Deserialize<AiQuizResponse>(responseString, JsonOptions);

                if (aiResponse == null)
                {
                    throw new InvalidOperationException("Failed to deserialize AI service response");
                }

                return new GeneratedQuizDraftResponse(
                    aiResponse.Title,
                    aiResponse.Description,
                    request.EducationStage.ToString(),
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
                        question.Explanation,
                        question.Answers.Select(answer => new GeneratedQuizAnswerResponse(
                            answer.Text, answer.IsCorrect, answer.Explanation)).ToList())).ToList());
            }
            catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
            {
                throw;
            }
            catch (HttpRequestException ex)
            {
                _logger.LogError(ex, "Error calling AI service: {Message}", ex.Message);
                throw new InvalidOperationException("Failed to connect to AI service", ex);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in AI quiz generation: {Message}", ex.Message);
                throw new InvalidOperationException("Failed to generate AI quiz", ex);
            }
        }
    }
}
