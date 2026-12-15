using QuizMate.Application.Abstractions.Realtime;
using static QuizMate.Domain.Enums.WebSocketEnum;
using System.Security.Cryptography;
using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Classrooms.Requests;
using QuizMate.Domain.Classrooms.Entities;
using QuizMate.Domain.Classrooms.Repositories;
using QuizMate.Domain.Common;
using QuizMate.Domain.Curriculum.Repositories;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Classrooms.Commands.Classrooms
{
    internal sealed class ClassroomCommandService : IClassroomCommandService
    {
        private const string JoinCodeAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

        private readonly IClassroomRepository _classroomRepo;
        private readonly IClassroomMemberRepository _classroomMemberRepo;
        private readonly IClassroomPermissionChecker _classroomPermissionChecker;
        private readonly ICurriculumRepository _curriculumRepo;
        private readonly IGradeRepository _gradeRepo;
        private readonly ISubjectRepository _subjectRepo;
        private readonly IAccountRealtimePusher _accountRealtimePusher;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;

        public ClassroomCommandService(IClassroomRepository classroomRepo
            , IClassroomMemberRepository classroomMemberRepo
            , IClassroomPermissionChecker classroomPermissionChecker
            , ICurriculumRepository curriculumRepo
            , IGradeRepository gradeRepo
            , ISubjectRepository subjectRepo
            , IAccountRealtimePusher accountRealtimePusher
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser)
        {
            _classroomRepo = classroomRepo;
            _classroomMemberRepo = classroomMemberRepo;
            _classroomPermissionChecker = classroomPermissionChecker;
            _curriculumRepo = curriculumRepo;
            _gradeRepo = gradeRepo;
            _subjectRepo = subjectRepo;
            _accountRealtimePusher = accountRealtimePusher;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
        }

        public async Task<int> CreateAsync(CreateClassroomRequest request, CancellationToken cancellationToken)
        {
            _classroomPermissionChecker.EnsureTeacherOrAdmin();
            await ValidateTaxonomyAsync(request.CurriculumId, request.GradeId, request.SubjectId, cancellationToken);

            var joinCode = await GenerateUniqueJoinCodeAsync(cancellationToken);
            var classroom = Classroom.Create(_currentUser.Id
                , request.Name
                , request.Description
                , request.EducationStage
                , request.CurriculumId
                , request.GradeId
                , request.SubjectId
                , joinCode
                , request.RequireApproval);

            _classroomRepo.Add(classroom);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return classroom.Id;
        }

        public async Task<int> UpdateAsync(int id, UpdateClassroomRequest request, CancellationToken cancellationToken)
        {
            _classroomPermissionChecker.EnsureTeacherOrAdmin();
            var classroom = await _classroomPermissionChecker.EnsureCanManageAsync(id, cancellationToken);
            await ValidateTaxonomyAsync(request.CurriculumId, request.GradeId, request.SubjectId, cancellationToken);

            classroom.Update(request.Name
                , request.Description
                , request.EducationStage
                , request.CurriculumId
                , request.GradeId
                , request.SubjectId
                , request.RequireApproval);

            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return classroom.Id;
        }

        public async Task<string> RegenerateJoinCodeAsync(int id, CancellationToken cancellationToken)
        {
            _classroomPermissionChecker.EnsureTeacherOrAdmin();
            var classroom = await _classroomPermissionChecker.EnsureCanManageAsync(id, cancellationToken);
            var joinCode = await GenerateUniqueJoinCodeAsync(cancellationToken);
            classroom.RegenerateJoinCode(joinCode);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return classroom.JoinCode;
        }

        public async Task<int> ArchiveAsync(int id, CancellationToken cancellationToken)
        {
            _classroomPermissionChecker.EnsureTeacherOrAdmin();
            var classroom = await _classroomPermissionChecker.EnsureCanManageAsync(id, cancellationToken);
            classroom.Archive();
            var affected = await _classroomMemberRepo.GetActiveStudentIdsAsync(id, cancellationToken);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _accountRealtimePusher.NotifyAsync(affected.Append(classroom.TeacherId), MessageContentType.AccessChanged);
            return classroom.Id;
        }

        public async Task<int> ReactivateAsync(int id, CancellationToken cancellationToken)
        {
            _classroomPermissionChecker.EnsureTeacherOrAdmin();
            var classroom = await _classroomPermissionChecker.EnsureCanManageAsync(id, cancellationToken);
            classroom.Reactivate();
            var affected = await _classroomMemberRepo.GetActiveStudentIdsAsync(id, cancellationToken);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _accountRealtimePusher.NotifyAsync(affected.Append(classroom.TeacherId), MessageContentType.AccessChanged);
            return classroom.Id;
        }

        public async Task DeleteAsync(int id, CancellationToken cancellationToken)
        {
            _classroomPermissionChecker.EnsureTeacherOrAdmin();
            var classroom = await _classroomPermissionChecker.EnsureCanManageAsync(id, cancellationToken);
            var affected = await _classroomMemberRepo.GetActiveStudentIdsAsync(id, cancellationToken);
            _classroomRepo.Remove(classroom);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _accountRealtimePusher.NotifyAsync(affected.Append(classroom.TeacherId), MessageContentType.AccessChanged);
        }

        private async Task ValidateTaxonomyAsync(int? curriculumId
            , int? gradeId
            , int? subjectId
            , CancellationToken cancellationToken)
        {
            if (curriculumId.HasValue && !await _curriculumRepo.ExistsAsync(curriculumId.Value, cancellationToken))
            {
                throw new NotFoundException("Curriculum not found.");
            }

            if (gradeId.HasValue && !await _gradeRepo.ExistsAsync(gradeId.Value, cancellationToken))
            {
                throw new NotFoundException("Grade not found.");
            }

            if (subjectId.HasValue && !await _subjectRepo.ExistsAsync(subjectId.Value, cancellationToken))
            {
                throw new NotFoundException("Subject not found.");
            }
        }

        private async Task<string> GenerateUniqueJoinCodeAsync(CancellationToken cancellationToken)
        {
            for (var attempt = 0; attempt < 10; attempt++)
            {
                var candidate = GenerateCode(8);
                if (!await _classroomRepo.JoinCodeExistsAsync(candidate, cancellationToken))
                {
                    return candidate;
                }
            }

            return GenerateCode(10);
        }

        private static string GenerateCode(int length)
        {
            Span<char> chars = stackalloc char[length];
            for (var index = 0; index < length; index++)
            {
                chars[index] = JoinCodeAlphabet[RandomNumberGenerator.GetInt32(JoinCodeAlphabet.Length)];
            }

            return new string(chars);
        }
    }
}
