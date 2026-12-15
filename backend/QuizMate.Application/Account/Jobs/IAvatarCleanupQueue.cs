namespace QuizMate.Application.Account.Jobs
{
    public interface IAvatarCleanupQueue
    {
        void Enqueue(string publicId);
    }
}
