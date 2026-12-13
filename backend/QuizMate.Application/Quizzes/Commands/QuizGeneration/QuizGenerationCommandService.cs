using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Common;
using QuizMate.Domain.Curriculum.Repositories;
using QuizMate.Domain.Exceptions;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Abstractions.Caching;
using QuizMate.Application.Interfaces;
using QuizMate.Contracts.QuizGeneration.Requests;
using QuizMate.Contracts.QuizGeneration.Responses;
using QuizMate.Domain.Enums;

namespace QuizMate.Application.Quizzes.Commands.QuizGeneration
{
    internal sealed class QuizGenerationCommandService : IQuizGenerationCommandService
    {
        private readonly ISubjectRepository _subjectRepo;
        private readonly ITopicRepository _topicRepo;
        private readonly IQuizAiService _quizAiService;
        private readonly ICurrentUser _currentUser;
        private readonly IRateLimitService _rateLimitService;

        public QuizGenerationCommandService(IQuizAiService quizAiService
            , ISubjectRepository subjectRepo
            , ITopicRepository topicRepo
            , ICurrentUser currentUser
            , IRateLimitService rateLimitService)
        {
            _quizAiService = quizAiService;
            _subjectRepo = subjectRepo;
            _topicRepo = topicRepo;
            _currentUser = currentUser;
            _rateLimitService = rateLimitService;
        }

        public async Task<GeneratedQuizDraftResponse> GenerateAsync(GenerateQuizRequest request, CancellationToken cancellationToken)
        {
            await _rateLimitService.HitAsync(RateLimitPolicy.QuizGeneration, _currentUser.Id.ToString(), cancellationToken);
            EnumValues.Parse<QuizDifficulty>(request.Difficulty, "A quiz difficulty");
            var subject = await _subjectRepo.GetActiveQuery()
                .Where(s => s.Id == request.SubjectId && s.Grade.IsActive && s.Grade.Curriculum.IsActive)
                .Select(s => new
                {
                    s.Name,
                    s.GradeId,
                    GradeName = s.Grade.Name,
                    s.Grade.EducationStage,
                    s.Grade.CurriculumId,
                    CurriculumName = s.Grade.Curriculum.Name,
                })
                .FirstOrDefaultAsync(cancellationToken);

            if (subject == null
                || (request.GradeId.HasValue && request.GradeId != subject.GradeId)
                || (request.CurriculumId.HasValue && request.CurriculumId != subject.CurriculumId))
            {
                throw new BadRequestException("Select an active subject in the chosen curriculum and grade.");
            }

            string? topicName = null;
            if (request.TopicId is int topicId)
            {
                topicName = await _topicRepo.GetActiveVisibleByIdQuery(topicId, _currentUser.Id, _currentUser.IsAdmin)
                    .Where(t => t.SubjectId == request.SubjectId)
                    .Select(t => t.Name)
                    .FirstOrDefaultAsync(cancellationToken)
                    ?? throw new BadRequestException("Select an available topic for this subject.");
            }

            // Older Studio clients default the stage even when the subject belongs to another grade.
            var context = new QuizGenerationContext(subject.CurriculumId
                , subject.CurriculumName
                , subject.GradeId
                , subject.GradeName
                , subject.EducationStage.ToString()
                , subject.Name
                , topicName);
            var draft = await _quizAiService.GenerateQuizAsync(request, context, cancellationToken);
            return draft with { CurriculumId = context.CurriculumId, GradeId = context.GradeId };
        }
    }
}
