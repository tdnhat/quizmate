namespace QuizMate.Domain.Entities
{
    public class SavedQuiz
    {
        public int Id { get; set; }
        public int AppUserId { get; set; }
        public int QuizId { get; set; }

        public AppUser AppUser { get; set; }
        public Quiz Quiz { get; set; }
    }
}