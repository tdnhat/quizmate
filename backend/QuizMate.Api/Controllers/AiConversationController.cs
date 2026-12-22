using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.AiChat.Commands.AiConversations;
using QuizMate.Application.AiChat.Commands.AiMessages;
using QuizMate.Application.AiChat.Commands.AiProposals;
using QuizMate.Application.AiChat.Queries.AiConversations;
using QuizMate.Contracts.AiChat.Requests;
using QuizMate.Contracts.AiChat.Responses;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Quizzes.Responses;

namespace QuizMate.Api.Controllers;

[ApiController]
[Route("api/ai-conversations")]
[Authorize]
public sealed class AiConversationController : ControllerBase
{
    private static readonly JsonSerializerOptions SseJsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
        Converters = { new JsonStringEnumConverter(JsonNamingPolicy.CamelCase) },
    };

    private readonly ICommandDispatcher _commandDispatcher;
    private readonly IQueryDispatcher _queryDispatcher;
    private readonly ISendAiMessageService _sendAiMessageService;

    public AiConversationController(
        ICommandDispatcher commandDispatcher,
        IQueryDispatcher queryDispatcher,
        ISendAiMessageService sendAiMessageService)
    {
        _commandDispatcher = commandDispatcher;
        _queryDispatcher = queryDispatcher;
        _sendAiMessageService = sendAiMessageService;
    }

    [HttpPost]
    public async Task<ActionResult<AiConversationDetailsResponse>> Create(
        [FromBody] CreateAiConversationRequest request,
        CancellationToken cancellationToken)
    {
        var response = await _commandDispatcher.SendAsync(new CreateAiConversationCommand(request), cancellationToken);
        return CreatedAtAction(nameof(GetById), new { id = response.Id }, response);
    }

    [HttpGet]
    public Task<PagingResult<AiConversationSummaryResponse>> List(
        [FromQuery] ListAiConversationsRequest request,
        CancellationToken cancellationToken) =>
        _queryDispatcher.QueryAsync(new ListAiConversationsQuery(request), cancellationToken);

    [HttpGet("{id:int}")]
    public Task<AiConversationDetailsResponse> GetById(
        [FromRoute] int id,
        CancellationToken cancellationToken) =>
        _queryDispatcher.QueryAsync(new GetAiConversationByIdQuery(id), cancellationToken);

    [HttpPatch("{id:int}")]
    public Task<AiConversationSummaryResponse> Rename(
        [FromRoute] int id,
        [FromBody] RenameAiConversationRequest request,
        CancellationToken cancellationToken) =>
        _commandDispatcher.SendAsync(new RenameAiConversationCommand(id, request), cancellationToken);

    [HttpPost("{id:int}/archive")]
    public async Task<IActionResult> Archive(
        [FromRoute] int id,
        CancellationToken cancellationToken)
    {
        await _commandDispatcher.SendAsync(new ArchiveAiConversationCommand(id), cancellationToken);
        return NoContent();
    }

    [HttpPost("{id:int}/messages")]
    public async Task SendMessage(
        [FromRoute] int id,
        [FromBody] SendAiMessageRequest request,
        CancellationToken cancellationToken)
    {
        // Phase 1 runs before SSE headers are written so 400/404/409/429/503 return standard ProblemDetails.
        var prepared = await _sendAiMessageService.PrepareAsync(id, request, cancellationToken);

        Response.StatusCode = StatusCodes.Status200OK;
        Response.Headers.ContentType = "text/event-stream; charset=utf-8";
        Response.Headers.CacheControl = "no-cache";
        Response.Headers["X-Accel-Buffering"] = "no";

        await foreach (var streamEvent in _sendAiMessageService.StreamAsync(prepared, cancellationToken))
        {
            var eventName = streamEvent.Type.ToString().ToLowerInvariant();
            var payload = JsonSerializer.Serialize(streamEvent, SseJsonOptions);
            await Response.WriteAsync($"event: {eventName}\ndata: {payload}\n\n", cancellationToken);
            await Response.Body.FlushAsync(cancellationToken);
        }
    }

    [HttpPost("{id:int}/messages/{messageId:int}/apply")]
    public Task<SaveQuizDraftResponse> ApplyProposal(
        [FromRoute] int id,
        [FromRoute] int messageId,
        [FromBody] ApplyAiProposalRequest request,
        CancellationToken cancellationToken) =>
        _commandDispatcher.SendAsync(new ApplyAiProposalCommand(id, messageId, request), cancellationToken);

    [HttpPost("{id:int}/messages/{messageId:int}/dismiss")]
    public async Task<IActionResult> DismissProposal(
        [FromRoute] int id,
        [FromRoute] int messageId,
        CancellationToken cancellationToken)
    {
        await _commandDispatcher.SendAsync(new DismissAiProposalCommand(id, messageId), cancellationToken);
        return NoContent();
    }
}
