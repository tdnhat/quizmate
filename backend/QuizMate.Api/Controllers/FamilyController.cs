using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.Account.Commands.Family;
using QuizMate.Application.Account.Queries.Family;
using QuizMate.Contracts.Account.Requests;
using QuizMate.Contracts.Account.Responses;
using QuizMate.Domain.Constants;

namespace QuizMate.Api.Controllers
{
    [Route("api/family")]
    [ApiController]
    [Authorize]
    public sealed class FamilyController : ControllerBase
    {
        private readonly ICommandDispatcher _commandDispatcher;
        private readonly IQueryDispatcher _queryDispatcher;

        public FamilyController(ICommandDispatcher commandDispatcher
            , IQueryDispatcher queryDispatcher)
        {
            _commandDispatcher = commandDispatcher;
            _queryDispatcher = queryDispatcher;
        }

        [HttpPost("invite-codes")]
        [Authorize(Roles = $"{RoleNames.Parent},{RoleNames.Admin}")]
        public Task<FamilyInviteResponse> CreateInviteCode(CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new CreateFamilyInviteCommand(), cancellationToken);

        [HttpPost("links/accept")]
        [Authorize(Roles = $"{RoleNames.Student},{RoleNames.Admin}")]
        public Task<ParentStudentLinkResponse> AcceptInvite([FromBody] AcceptFamilyInviteRequest request, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new AcceptFamilyInviteCommand(request), cancellationToken);

        [HttpPost("children")]
        [Authorize(Roles = $"{RoleNames.Parent},{RoleNames.Admin}")]
        public async Task<ActionResult<ManagedChildResponse>> CreateManagedChild([FromBody] CreateManagedChildRequest request, CancellationToken cancellationToken)
        {
            var response = await _commandDispatcher.SendAsync(new CreateManagedChildCommand(request), cancellationToken);
            return CreatedAtAction(nameof(GetChildren), null, response);
        }

        [HttpGet("children")]
        [Authorize(Roles = $"{RoleNames.Parent},{RoleNames.Admin}")]
        public Task<List<LinkedChildResponse>> GetChildren(CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetLinkedChildrenQuery(), cancellationToken);

        [HttpGet("parents")]
        [Authorize(Roles = $"{RoleNames.Student},{RoleNames.Admin}")]
        public Task<List<LinkedParentResponse>> GetParents(CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetLinkedParentsQuery(), cancellationToken);

        [HttpPost("children/{studentId:int}/reset-password")]
        [Authorize(Roles = $"{RoleNames.Parent},{RoleNames.Admin}")]
        public async Task<IActionResult> ResetManagedChildPassword([FromRoute] int studentId
            , [FromBody] ResetManagedChildPasswordRequest request
            , CancellationToken cancellationToken)
        {
            await _commandDispatcher.SendAsync(new ResetManagedChildPasswordCommand(studentId, request), cancellationToken);
            return NoContent();
        }

        [HttpPost("children/{studentId:int}/upgrade")]
        [Authorize(Roles = $"{RoleNames.Parent},{RoleNames.Admin}")]
        public async Task<IActionResult> UpgradeManagedChild([FromRoute] int studentId
            , [FromBody] UpgradeManagedChildRequest request
            , CancellationToken cancellationToken)
        {
            await _commandDispatcher.SendAsync(new UpgradeManagedChildCommand(studentId, request), cancellationToken);
            return NoContent();
        }

        [HttpDelete("links/{linkId:int}")]
        public async Task<IActionResult> RevokeLink([FromRoute] int linkId, CancellationToken cancellationToken)
        {
            await _commandDispatcher.SendAsync(new RevokeFamilyLinkCommand(linkId), cancellationToken);
            return NoContent();
        }
    }
}
