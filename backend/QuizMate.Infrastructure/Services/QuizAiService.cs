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
        private readonly QuizAiServiceSettings _settings;

        public QuizAiService(
            HttpClient httpClient,
            IOptions<QuizAiServiceSettings> settings,
            ILogger<QuizAiService> logger)
        {
            _httpClient = httpClient;
            _logger = logger;
            _settings = settings.Value;

            // Configure base address from settings
            _httpClient.BaseAddress = new Uri(_settings.BaseUrl);
            _httpClient.Timeout = TimeSpan.FromSeconds(_settings.TimeoutSeconds);
        }

        public async Task<GeneratedQuizDraftResponse> GenerateQuizAsync(
            GenerateQuizRequest request,
            CancellationToken cancellationToken = default)
        {
            try
            {
                // Create the API request payload
                var payload = new
                {
                    title = request.Title,
                    difficulty = request.Difficulty,
                    num_questions = request.NumQuestions,
                    include_explanations = request.IncludeExplanations,
                    categoryId = request.CategoryId.ToString(System.Globalization.CultureInfo.InvariantCulture)
                };

                var content = new StringContent(
                    JsonSerializer.Serialize(payload),
                    Encoding.UTF8,
                    "application/json");

                _logger.LogInformation(
                    "Sending request to AI service for category {CategoryId} ({NumQuestions} questions)",
                    request.CategoryId,
                    request.NumQuestions);

                // Send the request to the Python service
                var response = await _httpClient.PostAsync("/api/quiz", content, cancellationToken);

                // Read response content regardless of status code
                var responseString = await response.Content.ReadAsStringAsync(cancellationToken);

                if (!response.IsSuccessStatusCode)
                {
                    _logger.LogError(
                        "AI service returned error: Status {StatusCode}, Content: {Content}",
                        response.StatusCode,
                        responseString);
                    throw new HttpRequestException($"AI service error: {response.StatusCode}. Response: {responseString}");
                }

                // Parse the response into the AiQuizResponse class
                var aiResponse = JsonSerializer.Deserialize<AiQuizResponse>(responseString, JsonOptions);

                if (aiResponse == null)
                {
                    throw new InvalidOperationException("Failed to deserialize AI service response");
                }

                return new GeneratedQuizDraftResponse(
                    aiResponse.Title, aiResponse.Description, request.CategoryId, aiResponse.Difficulty,
                    aiResponse.TimeMinutes, aiResponse.PassingScore, true, [],
                    aiResponse.Questions.Select(question => new GeneratedQuizQuestionResponse(
                        question.Text, question.QuestionType, question.Points, question.ImageUrl, question.Explanation,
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

    // Classes to deserialize Python service response
    public class AiQuizResponse
    {
        public string Title { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public string Difficulty { get; set; } = string.Empty;
        public string CategoryId { get; set; } = string.Empty;
        public int TimeMinutes { get; set; }
        public List<AiQuestion> Questions { get; set; } = new List<AiQuestion>();
        public int PassingScore { get; set; }
        public List<string> Tags { get; set; } = new List<string>();
    }

    public class AiQuestion
    {
        public string Text { get; set; } = string.Empty;
        public string QuestionType { get; set; } = string.Empty;
        public int Points { get; set; }
        public List<AiAnswer> Answers { get; set; } = new List<AiAnswer>();
        public string? Explanation { get; set; }
        public string? ImageUrl { get; set; }
    }

    public class AiAnswer
    {
        public string Text { get; set; } = string.Empty;
        public bool IsCorrect { get; set; }
        public string? Explanation { get; set; }
    }
} 