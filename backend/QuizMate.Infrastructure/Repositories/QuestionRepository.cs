using Microsoft.EntityFrameworkCore;
using QuizMate.Infrastructure.Data;
using QuizMate.Application.Interfaces;
using QuizMate.Domain.Entities;

namespace QuizMate.Infrastructure.Repositories
{
    public class QuestionRepository : IQuestionRepository
    {
        private readonly ApplicationDbContext _context;

        public QuestionRepository(ApplicationDbContext context)
        {
            _context = context;
        }
        public async Task<Question?> CreateQuestionAsync(Question question)
        {
            await _context.Questions.AddAsync(question);
            return question;
        }

        public async Task<bool> DeleteQuestionAsync(string id)
        {
            var question = await _context.Questions.FindAsync(id);
            if (question == null)
            {
                return false;
            }
            _context.Questions.Remove(question);
            return true;
        }
        public async Task<Question?> GetQuestionByIdAsync(string id)
        {
            return await _context.Questions.FindAsync(id);
        }

        public async Task<IEnumerable<Question>> GetQuestionsByQuizIdAsync(string quizId)
        {
            return await _context.Questions.Where(q => q.QuizId == quizId).ToListAsync();
        }

        public async Task<Question?> UpdateQuestionAsync(string id, Question question)
        {
            _context.Questions.Update(question);
            return question;
        }

    }
}