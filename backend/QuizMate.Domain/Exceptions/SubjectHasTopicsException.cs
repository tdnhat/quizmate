namespace QuizMate.Domain.Exceptions
{
    public sealed class SubjectHasTopicsException : ConflictException
    {
        public SubjectHasTopicsException(int topicCount)
            : base("Cannot delete a subject that has topics.")
        {
            TopicCount = topicCount;
        }

        public int TopicCount { get; }
    }
}
