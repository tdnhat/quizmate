using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Common;
using QuizMate.Domain.Curriculum.Repositories;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.QuestionBank.Repositories;
using QuizMate.Domain.QuestionBank.Entities;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Quizzes.Repositories;

namespace QuizMate.Application.Analytics.Commands.GeneratedQuizzes
{
    internal sealed class GeneratedQuizBuilder : IGeneratedQuizBuilder
    {
        private const int GeneratedQuizPassingScore = 50;

        private readonly IQuestionBankRepository _questionBankRepo;
        private readonly IQuizRepository _quizRepo;
        private readonly ISubjectRepository _subjectRepo;
        private readonly IUnitOfWork _unitOfWork;
        private readonly TimeProvider _timeProvider;

        public GeneratedQuizBuilder(IQuestionBankRepository questionBankRepo
            , IQuizRepository quizRepo
            , ISubjectRepository subjectRepo
            , IUnitOfWork unitOfWork
            , TimeProvider timeProvider)
        {
            _questionBankRepo = questionBankRepo;
            _quizRepo = quizRepo;
            _subjectRepo = subjectRepo;
            _unitOfWork = unitOfWork;
            _timeProvider = timeProvider;
        }

        public async Task<ActiveSubject> GetActiveSubjectAsync(int subjectId, CancellationToken cancellationToken)
        {
            var subject = await _subjectRepo.GetQuery(candidate => candidate.Id == subjectId)
                    .Select(candidate => new
                    {
                        candidate.Id,
                        candidate.Name,
                        candidate.IsActive,
                        candidate.GradeId,
                        candidate.Grade.CurriculumId,
                        candidate.Grade.EducationStage,
                    })
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Subject not found.");

            if (!subject.IsActive)
            {
                throw new BadRequestException("Selected subject is inactive.");
            }

            return new ActiveSubject(subject.Id, subject.Name, subject.GradeId, subject.CurriculumId, subject.EducationStage);
        }

        public async Task<List<QuestionDraft>> LoadBankDraftsAsync(IQueryable<QuestionBankItem> query
            , IReadOnlyList<int> bankIds
            , CancellationToken cancellationToken)
        {
            if (bankIds.Count == 0)
            {
                return [];
            }

            var bankItems = await _questionBankRepo.GetListWithAnswersAsync(query, bankIds, cancellationToken);
            if (bankItems.Count != bankIds.Count)
            {
                throw new NotFoundException("One or more requested question bank items were not found.");
            }

            var itemsById = bankItems.ToDictionary(bankItem => bankItem.Id);
            return bankIds.Select(bankId => itemsById[bankId].ToQuestionDraft()).ToList();
        }

        public async Task<(Quiz Quiz, Quiz Publication)> CreatePublishedAsync(int ownerId
            , string title
            , string description
            , ActiveSubject subject
            , int? primaryTopicId
            , IReadOnlyCollection<QuestionDraft> drafts
            , CancellationToken cancellationToken)
        {
            var details = new QuizDetails(title
                , description
                , subject.EducationStage
                , subject.CurriculumId
                , subject.GradeId
                , subject.Id
                , primaryTopicId
                , null
                , null
                , QuizDifficulty.Intermediate
                , GeneratedQuizPassingScore
                , false
                , []);

            var quiz = Quiz.Create(ownerId, details, drafts);
            _quizRepo.Add(quiz);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            var publication = quiz.Publish(_timeProvider.GetUtcNow().UtcDateTime);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return (quiz, publication);
        }
    }
}
