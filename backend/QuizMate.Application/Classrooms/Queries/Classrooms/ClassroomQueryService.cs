using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Common;
using QuizMate.Contracts.Classrooms.Requests;
using QuizMate.Contracts.Classrooms.Responses;
using QuizMate.Contracts.Common;
using QuizMate.Domain.Classrooms.Entities;
using QuizMate.Domain.Classrooms.Repositories;
using QuizMate.Domain.Constants;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Classrooms.Queries.Classrooms
{
    internal sealed class ClassroomQueryService : IClassroomQueryService
    {
        private readonly IClassroomRepository _classroomRepo;
        private readonly IClassroomMemberRepository _classroomMemberRepo;
        private readonly IClassroomGroupRepository _classroomGroupRepo;
        private readonly IClassroomPermissionChecker _classroomPermissionChecker;
        private readonly ICurrentUser _currentUser;

        public ClassroomQueryService(IClassroomRepository classroomRepo
            , IClassroomMemberRepository classroomMemberRepo
            , IClassroomGroupRepository classroomGroupRepo
            , IClassroomPermissionChecker classroomPermissionChecker
            , ICurrentUser currentUser)
        {
            _classroomRepo = classroomRepo;
            _classroomMemberRepo = classroomMemberRepo;
            _classroomGroupRepo = classroomGroupRepo;
            _classroomPermissionChecker = classroomPermissionChecker;
            _currentUser = currentUser;
        }

        public Task<PagingResult<ClassroomResponse>> ListTeachingAsync(ListClassroomsRequest request, CancellationToken cancellationToken)
        {
            if (!_currentUser.IsAdmin && !_currentUser.IsInRole(RoleNames.Teacher))
            {
                throw new ForbiddenException("Only teachers or administrators can view teaching classrooms.");
            }

            var query = _classroomRepo.GetManagedByQuery(_currentUser.Id, _currentUser.IsAdmin)
                .AsNoTracking();

            return ApplyFiltersAndPageAsync(query, request, null, cancellationToken);
        }

        public Task<PagingResult<ClassroomResponse>> ListEnrolledAsync(ListClassroomsRequest request, CancellationToken cancellationToken)
        {
            var query = _classroomRepo.GetEnrolledByStudentQuery(_currentUser.Id)
                .AsNoTracking();

            return ApplyFiltersAndPageAsync(query, request, _currentUser.Id, cancellationToken);
        }

        public async Task<ClassroomResponse> GetByIdAsync(int id, CancellationToken cancellationToken)
        {
            await _classroomPermissionChecker.EnsureCanAccessAsync(id, cancellationToken);

            return await _classroomRepo.GetQuery(classroom => classroom.Id == id)
                    .AsNoTracking()
                    .AsSplitQuery()
                    .Select(ClassroomResponse.GetSelection())
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Classroom not found.");
        }

        public async Task<List<ClassroomMemberResponse>> ListMembersAsync(int classroomId, CancellationToken cancellationToken)
        {
            var classroom = await _classroomPermissionChecker.EnsureCanAccessAsync(classroomId, cancellationToken);
            var canManage = _currentUser.IsAdmin || classroom.IsOwnedBy(_currentUser.Id);

            var query = _classroomMemberRepo.GetByClassroomQuery(classroomId, canManage)
                .AsNoTracking();

            return await query
                .OrderBy(member => member.Status)
                .ThenBy(member => member.JoinedAt)
                .ThenBy(member => member.Id)
                .Select(ClassroomMemberResponse.GetSelection())
                .ToListAsync(cancellationToken);
        }

        public async Task<List<ClassroomGroupResponse>> ListGroupsAsync(int classroomId, CancellationToken cancellationToken)
        {
            await _classroomPermissionChecker.EnsureCanManageAsync(classroomId, cancellationToken);

            return await _classroomGroupRepo.GetByClassroomQuery(classroomId)
                .AsNoTracking()
                .AsSplitQuery()
                .OrderBy(group => group.Name)
                .ThenBy(group => group.Id)
                .Select(ClassroomGroupResponse.GetSelection())
                .ToListAsync(cancellationToken);
        }

        private static Task<PagingResult<ClassroomResponse>> ApplyFiltersAndPageAsync(IQueryable<Classroom> query
            , ListClassroomsRequest request
            , int? studentId
            , CancellationToken cancellationToken)
        {
            if (!request.IncludeArchived)
            {
                query = query.Where(classroom => !classroom.IsArchived);
            }

            if (request.EducationStage.HasValue)
            {
                var stage = request.EducationStage.Value;
                query = query.Where(classroom => classroom.EducationStage == stage);
            }

            if (request.SubjectId.HasValue)
            {
                var subjectId = request.SubjectId.Value;
                query = query.Where(classroom => classroom.SubjectId == subjectId);
            }

            if (!string.IsNullOrWhiteSpace(request.Search))
            {
                var search = request.Search.Trim();
                query = query.Where(classroom => classroom.Name.Contains(search)
                    || (classroom.Description != null && classroom.Description.Contains(search)));
            }

            return query
                .OrderByDescending(classroom => classroom.CreatedAt)
                .ThenBy(classroom => classroom.Id)
                .AsSplitQuery()
                .Select(ClassroomResponse.GetSelection(studentId))
                .ToPagingResultAsync(request, cancellationToken);
        }
    }
}
