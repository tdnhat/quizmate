using QuizMate.Contracts.QuizSessionParticipant;

namespace QuizMate.Contracts.QuizSession
{
    public class QuizSessionDto
    {
        public int Id { get; set; }
        public int QuizId { get; set; }
        public string QuizTitle { get; set; }
        public int HostId { get; set; }
        public string HostName { get; set; }
        public string JoinCode { get; set; }
        public string Status { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? StartedAt { get; set; }
        public DateTime? EndedAt { get; set; }
        public int CurrentQuestionIndex { get; set; }
        public List<QuizSessionParticipantDto> Participants { get; set; }
    }
}