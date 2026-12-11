using System.ComponentModel.DataAnnotations;
using QuizMate.Contracts.Results.Requests;

namespace QuizMate.Contracts.QuizSessions.Requests
{
    /// <summary>
    /// One answer to the open question. Send the field that matches the question type, as for a solo attempt:
    /// <see cref="AnswerId"/> (single choice, true/false), <see cref="SelectedAnswerIds"/> (multiple choice),
    /// <see cref="TextAnswer"/> (fill in the blank), <see cref="MatchingPairs"/> or <see cref="OrderedAnswerIds"/>.
    /// </summary>
    public sealed class SubmitQuizSessionAnswerRequest
    {
        [Range(1, int.MaxValue)]
        public int QuestionId { get; set; }

        [Range(1, int.MaxValue)]
        public int? AnswerId { get; set; }

        public List<int>? SelectedAnswerIds { get; set; }

        public string? TextAnswer { get; set; }

        public List<MatchingPairRequest>? MatchingPairs { get; set; }

        public List<int>? OrderedAnswerIds { get; set; }

        public int? TimeTaken { get; set; }
    }
}
