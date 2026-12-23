namespace QuizMate.Application.Curriculum
{
    // Mirror the Vietnamese display labels in subject-display-name.utility.ts.
    // Resolve before building the database query so paging and counts agree.
    internal static class SubjectSearch
    {
        internal static (string Name, string? Alternative) Resolve(string term) =>
            term.Trim().Normalize().ToLowerInvariant() switch
            {
                "toán" => ("Mathematics", "Math"),
                "tiếng anh" => ("English", null),
                "tiếng việt" => ("Vietnamese", null),
                "ngữ văn" => ("Literature", null),
                "vật lý" => ("Physics", null),
                "hóa học" => ("Chemistry", null),
                "sinh học" => ("Biology", null),
                "lịch sử" => ("History", null),
                "địa lý" => ("Geography", null),
                "tin học" => ("Informatics", "Computer Science"),
                "khoa học" => ("Science", null),
                "khoa học tự nhiên" => ("Natural Science", null),
                "công nghệ" => ("Technology", null),
                "mỹ thuật" => ("Art", null),
                "âm nhạc" => ("Music", null),
                "giáo dục thể chất" => ("Physical Education", null),
                _ => (term, null),
            };
    }
}
