using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using QuizMate.Application.AiChat;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Api.Infrastructure
{
    public sealed class ApiExceptionHandler : IExceptionHandler
    {
        private readonly IProblemDetailsService _problemDetailsService;
        private readonly IHostEnvironment _hostEnvironment;
        private readonly ILogger<ApiExceptionHandler> _logger;

        public ApiExceptionHandler(IProblemDetailsService problemDetailsService
            , IHostEnvironment hostEnvironment
            , ILogger<ApiExceptionHandler> logger)
        {
            _problemDetailsService = problemDetailsService;
            _hostEnvironment = hostEnvironment;
            _logger = logger;
        }

        public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
        {
            if (exception is OperationCanceledException && httpContext.RequestAborted.IsCancellationRequested)
            {
                _logger.LogDebug("Request aborted by client for {Method} {Path}", httpContext.Request.Method, httpContext.Request.Path);
                httpContext.Response.StatusCode = StatusCodes.Status499ClientClosedRequest;
                return true;
            }

            var (status, title) = exception switch
            {
                AiChatUnavailableException => (StatusCodes.Status503ServiceUnavailable, "AI chat service unavailable"),
                AiChatProviderException { TimedOut: true } => (StatusCodes.Status504GatewayTimeout, "AI chat request timed out"),
                AiChatProviderException => (StatusCodes.Status502BadGateway, "AI chat request failed"),
                UnauthorizedException => (StatusCodes.Status401Unauthorized, "Unauthorized"),
                BadRequestException => (StatusCodes.Status400BadRequest, "Bad request"),
                ForbiddenException => (StatusCodes.Status403Forbidden, "Forbidden"),
                NotFoundException => (StatusCodes.Status404NotFound, "Not found"),
                ConflictException => (StatusCodes.Status409Conflict, "Conflict"),
                TooManyRequestsException => (StatusCodes.Status429TooManyRequests, "Too many requests"),
                DbUpdateConcurrencyException => (StatusCodes.Status409Conflict, "Conflict"),
                _ => (StatusCodes.Status500InternalServerError, "An unexpected error occurred"),
            };

            if (exception is DbUpdateConcurrencyException)
            {
                _logger.LogWarning(exception, "Concurrency conflict for {Method} {Path}", httpContext.Request.Method, httpContext.Request.Path);
            }
            else if (status == StatusCodes.Status500InternalServerError)
            {
                _logger.LogError(exception, "Unhandled exception for {Method} {Path}", httpContext.Request.Method, httpContext.Request.Path);
            }

            var detail = exception is DbUpdateConcurrencyException
                ? "The record was modified by another request. Please retry."
                : status < StatusCodes.Status500InternalServerError || _hostEnvironment.IsDevelopment()
                    ? exception.Message
                    : null;

            httpContext.Response.StatusCode = status;
            if (exception is TooManyRequestsException tooManyRequests)
            {
                httpContext.Response.Headers.RetryAfter =
                    ((int)Math.Ceiling(Math.Max(tooManyRequests.RetryAfter.TotalSeconds, 1))).ToString();
            }
            var problem = new ProblemDetails { Status = status, Title = title, Detail = detail };
            if (exception is AccountConflictException accountConflict)
            {
                problem.Extensions["code"] = accountConflict.Code;
            }
            else if (exception is MatrixShortageException shortage)
            {
                problem.Extensions["code"] = "MatrixShortage";
                problem.Extensions["ruleIndex"] = shortage.RuleIndex;
                problem.Extensions["requested"] = shortage.Requested;
                problem.Extensions["available"] = shortage.Available;
            }
            else if (exception is SubjectHasTopicsException blocked)
            {
                problem.Extensions["code"] = "SubjectHasTopics";
                problem.Extensions["topicCount"] = blocked.TopicCount;
            }
            else if (exception is QuizPublishValidationException publishValidation)
            {
                // The Studio shows every problem at once, keyed by question index and field.
                problem.Extensions["errors"] = publishValidation.Errors
                    .Select(error => new { error.QuestionIndex, error.QuestionId, error.Field, error.Message, error.IsBroken })
                    .ToList();
            }

            return await _problemDetailsService.TryWriteAsync(new ProblemDetailsContext
            {
                HttpContext = httpContext,
                Exception = exception,
                ProblemDetails = problem,
            });
        }
    }
}
