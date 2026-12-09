using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace QuizMate.Domain.Entities
{
    public class ResultAnswer
    {
        public int Id { get; set; }
        public int ResultId { get; set; }
        public int QuestionId { get; set; }
        public int AnswerId { get; set; }
        public bool IsCorrect { get; private set; }
        public int EarnedPoints { get; private set; } = 0;
        public Result Result { get; set; } = null!;
        public Question Question { get; set; } = null!;
        public Answer Answer { get; set; } = null!;

        internal void Grade(Answer selectedAnswer, int points)
        {
            IsCorrect = selectedAnswer.IsCorrect;
            EarnedPoints = IsCorrect ? points : 0;
        }
    }
}