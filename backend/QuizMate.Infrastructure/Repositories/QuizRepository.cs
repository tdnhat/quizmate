using Microsoft.EntityFrameworkCore;
using QuizMate.Infrastructure.Data;
using QuizMate.Contracts.Quiz;
using QuizMate.Domain.Helpers;
using QuizMate.Application.Interfaces;
using QuizMate.Domain.Entities;

namespace QuizMate.Infrastructure.Repositories
{
    public class QuizRepository : IQuizRepository

    {
        private readonly ApplicationDbContext _context;
        public QuizRepository(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<Quiz?> CreateQuizAsync(Quiz quiz)
        {
            quiz.Slug = await GenerateUniqueSlugAsync(quiz.Title);
            await _context.Quizzes.AddAsync(quiz);
            return quiz;
        }

        public async Task<bool> DeleteQuizAsync(string id)
        {
            var quiz = await _context.Quizzes
                .Include(q => q.Questions)
                    .ThenInclude(q => q.Answers)
                .Include(q => q.Results)
                    .ThenInclude(r => r.ResultAnswers)
                .FirstOrDefaultAsync(q => q.Id == id);

            if (quiz == null)
            {
                return false;
            }

            // First, delete all ResultAnswers that reference answers in this quiz
            foreach (var result in quiz.Results)
            {
                _context.ResultAnswers.RemoveRange(result.ResultAnswers);
            }
            
            // Then delete Results
            if (quiz.Results != null && quiz.Results.Any())
            {
                _context.Results.RemoveRange(quiz.Results);
            }

            // Delete QuizSessionAnswers that reference answers in this quiz
            foreach (var question in quiz.Questions)
            {
                foreach (var answer in question.Answers)
                {
                    var sessionAnswers = await _context.QuizSessionAnswers
                        .Where(sa => sa.AnswerId == answer.Id)
                        .ToListAsync();

                    _context.QuizSessionAnswers.RemoveRange(sessionAnswers);
                }

                // Also delete any QuizSessionAnswers that reference questions
                var questionSessionAnswers = await _context.QuizSessionAnswers
                    .Where(sa => sa.QuestionId == question.Id)
                    .ToListAsync();

                _context.QuizSessionAnswers.RemoveRange(questionSessionAnswers);
            }

            // Also remove any saved quiz references
            var savedQuizzes = await _context.SavedQuizzes
                .Where(sq => sq.QuizId == quiz.Id)
                .ToListAsync();

            _context.SavedQuizzes.RemoveRange(savedQuizzes);

            // Delete any quiz sessions associated with this quiz
            var quizSessions = await _context.QuizSessions
                .Where(qs => qs.QuizId == quiz.Id)
                .ToListAsync();

            foreach (var session in quizSessions)
            {
                // Delete participants (will cascade to their answers due to configuration)
                var participants = await _context.QuizSessionParticipants
                    .Where(p => p.QuizSessionId == session.Id)
                    .ToListAsync();

                _context.QuizSessionParticipants.RemoveRange(participants);
                _context.QuizSessions.Remove(session);
            }

            // Now remove the quiz itself
            _context.Quizzes.Remove(quiz);
            return true;
        }

        public Task<bool> ExistsAsync(string id, CancellationToken cancellationToken) =>
            _context.Quizzes.AnyAsync(q => q.Id == id, cancellationToken);

        public Task<Quiz?> GetForGradingAsync(string id, CancellationToken cancellationToken) =>
            _context.Quizzes
                .Include(q => q.Questions)
                    .ThenInclude(q => q.Answers)
                .FirstOrDefaultAsync(q => q.Id == id, cancellationToken);

        public Task<List<T>> ListByIdsAsync<T>(IReadOnlyCollection<string> ids, System.Linq.Expressions.Expression<Func<Quiz, T>> selection, CancellationToken cancellationToken) =>
            _context.Quizzes.AsNoTracking().Where(q => ids.Contains(q.Id)).Select(selection).ToListAsync(cancellationToken);

        public async Task<string> GenerateUniqueSlugAsync(string title)
        {
            var slug = SlugHelper.GenerateSlug(title);
            var existingQuiz = await _context.Quizzes.FirstOrDefaultAsync(q => q.Slug == slug);
            if (existingQuiz == null)
            {
                return slug;
            }
            return await GenerateUniqueSlugAsync(title + "-" + Guid.NewGuid().ToString("N").Substring(0, 4)); // Example: "quiz-1234"
        }


        public async Task<IEnumerable<Quiz>> GetAllQuizzesAsync(QuizQueryObject queryObject)
        {
            var query = _context.Quizzes
                .Include(q => q.Category)
                .Include(q => q.AppUser)
                .Include(q => q.Questions)
                    .ThenInclude(q => q.Answers)
                .AsQueryable();

            // Filter by search
            if (!string.IsNullOrEmpty(queryObject.Search))
            {
                query = query.Where(q => q.Title.Contains(queryObject.Search) || q.Description.Contains(queryObject.Search));
            }

            // Filter by category
            if (!string.IsNullOrEmpty(queryObject.CategorySlug))
            {
                query = query.Where(q => q.Category.Slug == queryObject.CategorySlug);
            }

            // Filter by difficulty
            if (!string.IsNullOrEmpty(queryObject.Difficulty))
            {
                query = query.Where(q => q.Difficulty == queryObject.Difficulty);
            }

            // Filter by duration
            if (queryObject.Duration != null)
            {
                query = query.Where(q => q.TimeMinutes <= queryObject.Duration);
            }

            // Filter by public/private
            if (queryObject.IsPublic != null)
            {
                query = query.Where(q => q.IsPublic == queryObject.IsPublic);
            }

            // Sorting
            switch (queryObject.SortBy?.ToLower())
            {
                case "title":
                    query = queryObject.IsDescending
                        ? query.OrderByDescending(q => q.Title)
                        : query.OrderBy(q => q.Title);
                    break;
                case "createdAt":
                    query = queryObject.IsDescending
                        ? query.OrderByDescending(q => q.CreatedAt)
                        : query.OrderBy(q => q.CreatedAt);
                    break;
                case "rating":
                    query = queryObject.IsDescending
                        ? query.OrderByDescending(q => q.Rating)
                        : query.OrderBy(q => q.Rating);
                    break;
                case "completions":
                    query = queryObject.IsDescending
                        ? query.OrderByDescending(q => q.Completions)
                        : query.OrderBy(q => q.Completions);
                    break;
                case "questionCount":
                    query = queryObject.IsDescending
                        ? query.OrderByDescending(q => q.QuestionCount)
                        : query.OrderBy(q => q.QuestionCount);
                    break;
                case "difficulty":
                    query = queryObject.IsDescending
                        ? query.OrderByDescending(q => q.Difficulty)
                        : query.OrderBy(q => q.Difficulty);
                    break;
                default:
                    // Default ordering
                    query = queryObject.IsDescending
                        ? query.OrderByDescending(q => q.CreatedAt)
                        : query.OrderBy(q => q.CreatedAt);
                    break;
            }

            // Pagination   
            return await query.Skip((queryObject.Page - 1) * queryObject.PageSize).Take(queryObject.PageSize).ToListAsync();
        }

        public async Task<IEnumerable<Quiz>> GetMyQuizzesAsync(string userId, QuizQueryObject queryObject)
        {
            var query = _context.Quizzes
                .Include(q => q.Category)
                .Include(q => q.AppUser)
                .Include(q => q.Questions)
                    .ThenInclude(q => q.Answers)
                .Where(q => q.AppUserId == userId)
                .AsQueryable();

            // Filter by search
            if (!string.IsNullOrEmpty(queryObject.Search))
            {
                query = query.Where(q => q.Title.Contains(queryObject.Search) || q.Description.Contains(queryObject.Search));
            }

            // Filter by category
            if (!string.IsNullOrEmpty(queryObject.CategorySlug))
            {
                query = query.Where(q => q.Category.Slug == queryObject.CategorySlug);
            }

            // Filter by difficulty
            if (!string.IsNullOrEmpty(queryObject.Difficulty))
            {
                query = query.Where(q => q.Difficulty == queryObject.Difficulty);
            }

            // Filter by duration
            if (queryObject.Duration != null)
            {
                query = query.Where(q => q.TimeMinutes <= queryObject.Duration);
            }

            // Filter by public/private
            if (queryObject.IsPublic != null)
            {
                query = query.Where(q => q.IsPublic == queryObject.IsPublic);
            }

            // Sorting
            switch (queryObject.SortBy?.ToLower())
            {
                case "title":
                    query = queryObject.IsDescending
                        ? query.OrderByDescending(q => q.Title)
                        : query.OrderBy(q => q.Title);
                    break;
                case "createdAt":
                    query = queryObject.IsDescending
                        ? query.OrderByDescending(q => q.CreatedAt)
                        : query.OrderBy(q => q.CreatedAt);
                    break;
                case "rating":
                    query = queryObject.IsDescending
                        ? query.OrderByDescending(q => q.Rating)
                        : query.OrderBy(q => q.Rating);
                    break;
                case "completions":
                    query = queryObject.IsDescending
                        ? query.OrderByDescending(q => q.Completions)
                        : query.OrderBy(q => q.Completions);
                    break;
                case "questionCount":
                    query = queryObject.IsDescending
                        ? query.OrderByDescending(q => q.QuestionCount)
                        : query.OrderBy(q => q.QuestionCount);
                    break;
                case "difficulty":
                    query = queryObject.IsDescending
                        ? query.OrderByDescending(q => q.Difficulty)
                        : query.OrderBy(q => q.Difficulty);
                    break;
                default:
                    // Default ordering
                    query = queryObject.IsDescending
                        ? query.OrderByDescending(q => q.CreatedAt)
                        : query.OrderBy(q => q.CreatedAt);
                    break;
            }

            // Pagination
            return await query.Skip((queryObject.Page - 1) * queryObject.PageSize).Take(queryObject.PageSize).ToListAsync();
        }

        public async Task<Quiz?> GetQuizByIdAsync(string id)
        {
            return await _context.Quizzes
            .Include(q => q.Category)
            .Include(q => q.AppUser)
            .Include(q => q.Questions)
                .ThenInclude(q => q.Answers)
            .FirstOrDefaultAsync(q => q.Id == id);
        }

        public async Task<Quiz?> GetQuizBySlugAsync(string slug)
        {
            return await _context.Quizzes
                .Include(q => q.Category)
                .Include(q => q.AppUser)
                .Include(q => q.Questions)
                    .ThenInclude(q => q.Answers)
                .FirstOrDefaultAsync(q => q.Slug == slug);
        }

        public async Task<IEnumerable<Quiz>> GetQuizzesByCategorySlugAsync(string slug)
        {
            return await _context.Quizzes
                .Include(q => q.Category)
                .Include(q => q.AppUser)
                .Include(q => q.Questions)
                .Where(q => q.Category.Slug == slug)
                .ToListAsync();
        }
        public async Task<Quiz?> UpdateQuizAsync(string id, Quiz quiz)
        {
            var existingQuiz = await _context.Quizzes
                .Include(q => q.Questions)
                    .ThenInclude(q => q.Answers)
                .FirstOrDefaultAsync(q => q.Id == id);

            if (existingQuiz == null)
            {
                return null;
            }

            existingQuiz.Title = quiz.Title;
            existingQuiz.Description = quiz.Description;
            existingQuiz.CategoryId = quiz.CategoryId;
            existingQuiz.Thumbnail = quiz.Thumbnail;
            existingQuiz.TimeMinutes = quiz.TimeMinutes;
            existingQuiz.PassingScore = quiz.PassingScore;
            existingQuiz.IsPublic = quiz.IsPublic;
            existingQuiz.Difficulty = quiz.Difficulty;
            existingQuiz.QuestionCount = quiz.Questions.Count;
            existingQuiz.Tags = quiz.Tags;
            existingQuiz.Slug = await GenerateUniqueSlugAsync(quiz.Title);

            var questionIdsToKeep = quiz.Questions.Select(q => q.Id).ToList();
            var questionsToRemove = existingQuiz.Questions
                .Where(q => !questionIdsToKeep.Contains(q.Id))
                .ToList();

            foreach (var questionToRemove in questionsToRemove)
            {
                existingQuiz.Questions.Remove(questionToRemove);
                _context.Questions.Remove(questionToRemove);
            }

            foreach (var updatedQuestion in quiz.Questions)
            {
                var existingQuestion = existingQuiz.Questions
                    .FirstOrDefault(q => q.Id == updatedQuestion.Id);

                if (existingQuestion == null)
                {
                    updatedQuestion.QuizId = existingQuiz.Id;
                    existingQuiz.Questions.Add(updatedQuestion);
                }
                else
                {
                    existingQuestion.Text = updatedQuestion.Text;
                    existingQuestion.QuestionType = updatedQuestion.QuestionType;
                    existingQuestion.Points = updatedQuestion.Points;
                    existingQuestion.ImageUrl = updatedQuestion.ImageUrl;
                    existingQuestion.Explanation = updatedQuestion.Explanation;

                    var answerIdsToKeep = updatedQuestion.Answers.Select(a => a.Id).ToList();
                    var answersToRemove = existingQuestion.Answers
                        .Where(a => !answerIdsToKeep.Contains(a.Id))
                        .ToList();

                    foreach (var answerToRemove in answersToRemove)
                    {
                        existingQuestion.Answers.Remove(answerToRemove);
                        _context.Answers.Remove(answerToRemove);
                    }

                    foreach (var updatedAnswer in updatedQuestion.Answers)
                    {
                        var existingAnswer = existingQuestion.Answers
                            .FirstOrDefault(a => a.Id == updatedAnswer.Id);

                        if (existingAnswer == null)
                        {
                            updatedAnswer.QuestionId = existingQuestion.Id;
                            existingQuestion.Answers.Add(updatedAnswer);
                        }
                        else
                        {
                            existingAnswer.Text = updatedAnswer.Text;
                            existingAnswer.IsCorrect = updatedAnswer.IsCorrect;
                            existingAnswer.Explanation = updatedAnswer.Explanation;
                        }
                    }
                }
            }

            return existingQuiz;
        }

        public async Task<bool> IsImageUsedByOtherUserAsync(string publicId, string userId)
        {
            // Cloudinary URLs end with ".../{folder}/{publicId}.{ext}"
            var escaped = publicId.Replace("\\", "\\\\").Replace("%", "\\%").Replace("_", "\\_");
            var pattern = $"%/{escaped}.%";

            var usedAsThumbnail = await _context.Quizzes.AnyAsync(q =>
                q.AppUserId != userId && q.Thumbnail != null && EF.Functions.Like(q.Thumbnail, pattern, "\\"));
            if (usedAsThumbnail)
            {
                return true;
            }

            return await _context.Questions.AnyAsync(q =>
                q.Quiz.AppUserId != userId && q.ImageUrl != null && EF.Functions.Like(q.ImageUrl, pattern, "\\"));
        }
    }
}