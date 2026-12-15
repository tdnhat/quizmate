using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.Analytics.Commands.RemedialAssignments;
using QuizMate.Application.Analytics.Queries.Analytics;
using QuizMate.Application.Assignments.Commands.Assignments;
using QuizMate.Application.Assignments.Queries.Assignments;
using QuizMate.Application.Classrooms.Commands.Classrooms;
using QuizMate.Application.Classrooms.Queries.Classrooms;
using QuizMate.Contracts.Analytics.Requests;
using QuizMate.Contracts.Analytics.Responses;
using QuizMate.Contracts.Assignments.Requests;
using QuizMate.Contracts.Assignments.Responses;
using QuizMate.Contracts.Classrooms.Requests;
using QuizMate.Contracts.Classrooms.Responses;
using QuizMate.Contracts.Common;
using QuizMate.Domain.Constants;

namespace QuizMate.Api.Controllers
{
    [Route("api/classrooms")]
    [ApiController]
    [Authorize]
    public sealed class ClassroomController : ControllerBase
    {
        private readonly ICommandDispatcher _commandDispatcher;
        private readonly IQueryDispatcher _queryDispatcher;

        public ClassroomController(ICommandDispatcher commandDispatcher
            , IQueryDispatcher queryDispatcher)
        {
            _commandDispatcher = commandDispatcher;
            _queryDispatcher = queryDispatcher;
        }

        [HttpGet("teaching")]
        [Authorize(Roles = $"{RoleNames.Teacher},{RoleNames.Admin}")]
        public Task<PagingResult<ClassroomResponse>> GetTeachingClassrooms([FromQuery] ListClassroomsRequest request, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetTeachingClassroomsQuery(request), cancellationToken);

        [HttpGet("enrolled")]
        public Task<PagingResult<ClassroomResponse>> GetEnrolledClassrooms([FromQuery] ListClassroomsRequest request, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetEnrolledClassroomsQuery(request), cancellationToken);

        [HttpGet("{id:int}")]
        public Task<ClassroomResponse> GetClassroomById([FromRoute] int id, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetClassroomByIdQuery(id), cancellationToken);

        [HttpPost]
        [Authorize(Roles = $"{RoleNames.Teacher},{RoleNames.Admin}")]
        public async Task<ActionResult<int>> CreateClassroom([FromBody] CreateClassroomRequest request, CancellationToken cancellationToken)
        {
            var id = await _commandDispatcher.SendAsync(new CreateClassroomCommand(request), cancellationToken);
            return CreatedAtAction(nameof(GetClassroomById), new { id }, id);
        }

        [HttpPut("{id:int}")]
        [Authorize(Roles = $"{RoleNames.Teacher},{RoleNames.Admin}")]
        public Task<int> UpdateClassroom([FromRoute] int id
            , [FromBody] UpdateClassroomRequest request
            , CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new UpdateClassroomCommand(id, request), cancellationToken);

        [HttpPost("{id:int}/regenerate-join-code")]
        [Authorize(Roles = $"{RoleNames.Teacher},{RoleNames.Admin}")]
        public Task<string> RegenerateJoinCode([FromRoute] int id, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new RegenerateClassroomJoinCodeCommand(id), cancellationToken);

        [HttpPost("{id:int}/archive")]
        [Authorize(Roles = $"{RoleNames.Teacher},{RoleNames.Admin}")]
        public Task<int> ArchiveClassroom([FromRoute] int id, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new ArchiveClassroomCommand(id), cancellationToken);

        [HttpPost("{id:int}/reactivate")]
        [Authorize(Roles = $"{RoleNames.Teacher},{RoleNames.Admin}")]
        public Task<int> ReactivateClassroom([FromRoute] int id, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new ReactivateClassroomCommand(id), cancellationToken);

        [HttpDelete("{id:int}")]
        [Authorize(Roles = $"{RoleNames.Teacher},{RoleNames.Admin}")]
        public async Task<IActionResult> DeleteClassroom([FromRoute] int id, CancellationToken cancellationToken)
        {
            await _commandDispatcher.SendAsync(new DeleteClassroomCommand(id), cancellationToken);
            return NoContent();
        }

        [HttpPost("join")]
        public Task<JoinClassroomResponse> JoinClassroom([FromBody] JoinClassroomRequest request, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new JoinClassroomCommand(request), cancellationToken);

        [HttpGet("{id:int}/members")]
        public Task<List<ClassroomMemberResponse>> GetMembers([FromRoute] int id, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetClassroomMembersQuery(id), cancellationToken);

        [HttpPost("{id:int}/members/{studentId:int}/approve")]
        [Authorize(Roles = $"{RoleNames.Teacher},{RoleNames.Admin}")]
        public async Task<IActionResult> ApproveMember([FromRoute] int id
            , [FromRoute] int studentId
            , CancellationToken cancellationToken)
        {
            await _commandDispatcher.SendAsync(new ApproveClassroomMemberCommand(id, studentId), cancellationToken);
            return NoContent();
        }

        [HttpDelete("{id:int}/members/{studentId:int}")]
        public async Task<IActionResult> RemoveMember([FromRoute] int id
            , [FromRoute] int studentId
            , CancellationToken cancellationToken)
        {
            await _commandDispatcher.SendAsync(new RemoveClassroomMemberCommand(id, studentId), cancellationToken);
            return NoContent();
        }

        [HttpGet("{id:int}/groups")]
        [Authorize(Roles = $"{RoleNames.Teacher},{RoleNames.Admin}")]
        public Task<List<ClassroomGroupResponse>> GetGroups([FromRoute] int id, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetClassroomGroupsQuery(id), cancellationToken);

        [HttpPost("{id:int}/groups")]
        [Authorize(Roles = $"{RoleNames.Teacher},{RoleNames.Admin}")]
        public async Task<ActionResult<int>> CreateGroup([FromRoute] int id
            , [FromBody] CreateClassroomGroupRequest request
            , CancellationToken cancellationToken)
        {
            var groupId = await _commandDispatcher.SendAsync(new CreateClassroomGroupCommand(id, request), cancellationToken);
            return CreatedAtAction(nameof(GetGroups), new { id }, groupId);
        }

        [HttpPut("{id:int}/groups/{groupId:int}")]
        [Authorize(Roles = $"{RoleNames.Teacher},{RoleNames.Admin}")]
        public Task<int> UpdateGroup([FromRoute] int id
            , [FromRoute] int groupId
            , [FromBody] UpdateClassroomGroupRequest request
            , CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new UpdateClassroomGroupCommand(id, groupId, request), cancellationToken);

        [HttpPut("{id:int}/groups/{groupId:int}/members")]
        [Authorize(Roles = $"{RoleNames.Teacher},{RoleNames.Admin}")]
        public async Task<IActionResult> SetGroupMembers([FromRoute] int id
            , [FromRoute] int groupId
            , [FromBody] SetClassroomGroupMembersRequest request
            , CancellationToken cancellationToken)
        {
            await _commandDispatcher.SendAsync(new SetClassroomGroupMembersCommand(id, groupId, request), cancellationToken);
            return NoContent();
        }

        [HttpDelete("{id:int}/groups/{groupId:int}")]
        [Authorize(Roles = $"{RoleNames.Teacher},{RoleNames.Admin}")]
        public async Task<IActionResult> DeleteGroup([FromRoute] int id
            , [FromRoute] int groupId
            , CancellationToken cancellationToken)
        {
            await _commandDispatcher.SendAsync(new DeleteClassroomGroupCommand(id, groupId), cancellationToken);
            return NoContent();
        }

        [HttpGet("{id:int}/assignments")]
        public Task<PagingResult<AssignmentResponse>> GetClassroomAssignments([FromRoute] int id
            , [FromQuery] ListAssignmentsRequest request
            , CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetClassroomAssignmentsQuery(id, request), cancellationToken);

        [HttpPost("{id:int}/assignments")]
        [Authorize(Roles = $"{RoleNames.Teacher},{RoleNames.Admin}")]
        public async Task<ActionResult<int>> CreateAssignment([FromRoute] int id
            , [FromBody] CreateAssignmentRequest request
            , CancellationToken cancellationToken)
        {
            var assignmentId = await _commandDispatcher.SendAsync(new CreateAssignmentCommand(id, request), cancellationToken);
            return CreatedAtAction(nameof(AssignmentController.GetAssignmentById), "Assignment", new { id = assignmentId }, assignmentId);
        }

        [HttpGet("{id:int}/gradebook")]
        [Authorize(Roles = $"{RoleNames.Teacher},{RoleNames.Admin}")]
        public Task<ClassroomGradebookResponse> GetGradebook([FromRoute] int id, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetClassroomGradebookQuery(id), cancellationToken);

        [HttpGet("{id:int}/heatmap")]
        [Authorize(Roles = $"{RoleNames.Teacher},{RoleNames.Admin}")]
        public Task<ClassKnowledgeHeatmapResponse> GetHeatmap([FromRoute] int id
            , [FromQuery] int? subjectId
            , CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetClassroomHeatmapQuery(id, subjectId), cancellationToken);

        [HttpPost("{id:int}/remedial-assignments")]
        [Authorize(Roles = $"{RoleNames.Teacher},{RoleNames.Admin}")]
        public async Task<ActionResult<RemedialAssignmentResponse>> CreateRemedialAssignment([FromRoute] int id
            , [FromBody] CreateRemedialAssignmentRequest request
            , CancellationToken cancellationToken)
        {
            var response = await _commandDispatcher.SendAsync(new CreateRemedialAssignmentCommand(id, request), cancellationToken);
            return CreatedAtAction(nameof(AssignmentController.GetAssignmentById), "Assignment", new { id = response.AssignmentId }, response);
        }
    }
}
