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
    /// <summary>
    /// Typed client for the AI quiz service. <c>AddHttpClient</c> sets its base address and timeout from
    /// <see cref="QuizAiServiceSettings"/>.
    /// </summary>
    public sealed class QuizAiService : IQuizAiService
    {
        private static readonly JsonSerializerOptions JsonOptions = new()
        {
            PropertyNameCaseInsensitive = true,
        };

        private readonly HttpClient _httpClient;
        private readonly QuizAiConcurrencyGate _quizAiConcurrencyGate;
        private readonly QuizAiServiceSettings _quizAiServiceSettings;
        private readonly ILogger<QuizAiService> _logger;

        public QuizAiService(HttpClient httpClient
            , QuizAiConcurrencyGate quizAiConcurrencyGate
            , IOptions<QuizAiServiceSettings> quizAiServiceOptions
            , ILogger<QuizAiService> logger)
        {
            _httpClient = httpClient;
            _quizAiConcurrencyGate = quizAiConcurrencyGate;
            _quizAiServiceSettings = quizAiServiceOptions.Value;
            _logger = logger;
        }

        public async Task<GeneratedQuizDraftResponse> GenerateQuizAsync(GenerateQuizRequest request
            , QuizGenerationContext context
            , CancellationToken cancellationToken = default)
        {
            // Waiting for a slot counts against the same timeout the upstream call gets.
            var waitLimit = TimeSpan.FromSeconds(_quizAiServiceSettings.TimeoutSeconds);
            if (!await _quizAiConcurrencyGate.WaitAsync(waitLimit, cancellationToken))
            {
                _logger.LogWarning("Quiz generation waited {WaitSeconds}s for a free AI slot", waitLimit.TotalSeconds);
                throw new QuizGenerationException(timedOut: true);
            }

            try
            {
                var aiResponse = await RequestAsync(request, context, cancellationToken);
                return ToDraft(aiResponse, request, context);
            }
            catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
            {
                throw;
            }
            catch (OperationCanceledException)
            {
                throw new QuizGenerationException(timedOut: true);
            }
            catch (Exception exception) when (exception is not QuizGenerationException)
            {
                _logger.LogWarning("AI quiz generation failed with {ErrorType}", exception.GetType().Name);
                throw new QuizGenerationException();
            }
            finally
            {
                _quizAiConcurrencyGate.Release();
            }
        }

        private async Task<AiQuizResponse?> RequestAsync(GenerateQuizRequest request
            , QuizGenerationContext context
            , CancellationToken cancellationToken)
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

            using var content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json");

            _logger.LogInformation("Sending request to AI service for subject {SubjectId} ({NumQuestions} questions)"
                , request.SubjectId
                , request.NumQuestions);

            using var response = await _httpClient.PostAsync("/api/quiz", content, cancellationToken);
            if (!response.IsSuccessStatusCode)
            {
                _logger.LogWarning("Quiz generation upstream status {StatusCode}", response.StatusCode);
                throw new QuizGenerationException(response.StatusCode is System.Net.HttpStatusCode.GatewayTimeout
                    or System.Net.HttpStatusCode.RequestTimeout);
            }

            var responseString = await response.Content.ReadAsStringAsync(cancellationToken);
            return JsonSerializer.Deserialize<AiQuizResponse>(responseString, JsonOptions);
        }

        /// <summary>
        /// Keeps every usable question the paid response carried, up to the number asked for, and reports how many
        /// are missing. Fails only when none is usable. A missing title or an unknown difficulty falls back to the request.
        /// </summary>
        private GeneratedQuizDraftResponse ToDraft(AiQuizResponse? aiResponse
            , GenerateQuizRequest request
            , QuizGenerationContext context)
        {
            var usable = (aiResponse?.Questions ?? [])
                .Where(question => IsUsable(question, request.IncludeExplanations))
                .Take(request.NumQuestions)
                .ToList();
            if (aiResponse == null || usable.Count == 0)
            {
                throw new QuizGenerationException();
            }

            var missing = request.NumQuestions - usable.Count;
            if (missing > 0)
            {
                _logger.LogWarning("AI quiz generation returned {Usable} of {Requested} usable questions"
                    , usable.Count
                    , request.NumQuestions);
            }

            return new GeneratedQuizDraftResponse(
                string.IsNullOrWhiteSpace(aiResponse.Title) ? request.Title : aiResponse.Title,
                aiResponse.Description,
                context.EducationStage,
                request.SubjectId,
                request.TopicId,
                Enum.GetNames<QuizDifficulty>().Contains(aiResponse.Difficulty) ? aiResponse.Difficulty : request.Difficulty,
                aiResponse.TimeMinutes,
                aiResponse.PassingScore,
                true,
                [],
                usable.Select(question => new GeneratedQuizQuestionResponse(
                    question.Text,
                    question.QuestionType,
                    question.CognitiveLevel,
                    question.Points,
                    question.ImageUrl,
                    request.IncludeExplanations ? question.Explanation : null,
                    question.Answers
                        .Select(answer => new GeneratedQuizAnswerResponse(answer.Text
                            , answer.IsCorrect
                            , request.IncludeExplanations ? answer.Explanation : null))
                        .ToList()))
                    .ToList())
            {
                MissingQuestionCount = missing,
            };
        }

        private static bool IsUsable(AiQuestion? question, bool requireExplanation)
        {
            if (question?.Answers is not { Count: >= 2 } answers
                || string.IsNullOrWhiteSpace(question.Text) || question.Points <= 0
                || !Enum.GetNames<CognitiveLevel>().Contains(question.CognitiveLevel)
                || answers.Any(answer => answer == null || string.IsNullOrWhiteSpace(answer.Text))
                || (requireExplanation && string.IsNullOrWhiteSpace(question.Explanation)
                    && !answers.Any(answer => !string.IsNullOrWhiteSpace(answer.Explanation))))
            {
                return false;
            }

            var correct = answers.Count(answer => answer.IsCorrect);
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
