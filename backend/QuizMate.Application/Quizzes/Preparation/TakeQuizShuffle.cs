namespace QuizMate.Application.Quizzes.Preparation
{
    internal static class TakeQuizShuffle
    {
        // Seeds by question and caller so the same caller sees the same order on every load.
        public static void Apply<T>(List<T> items, int questionId, int callerId) =>
            Apply(items, unchecked((questionId * 397) ^ callerId));

        public static void Apply<T>(List<T> items, int seed)
        {
            // A seeded System.Random gives the same sequence on every run, unlike HashCode.Combine.
            var random = new Random(seed);
            for (var index = items.Count - 1; index > 0; index--)
            {
                var swapIndex = random.Next(index + 1);
                (items[index], items[swapIndex]) = (items[swapIndex], items[index]);
            }
        }
    }
}
