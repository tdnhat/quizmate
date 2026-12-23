namespace QuizMate.Domain.Exceptions
{
    public sealed class MatrixShortageException : BadRequestException
    {
        public MatrixShortageException(int ruleIndex, int requested, int available)
            : base($"Not enough matching questions in the question bank (requested {requested}, found {available}).")
        {
            RuleIndex = ruleIndex;
            Requested = requested;
            Available = available;
        }

        public int RuleIndex { get; }
        public int Requested { get; }
        public int Available { get; }
    }
}
