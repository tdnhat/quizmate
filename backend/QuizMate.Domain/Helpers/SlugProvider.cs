using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;

namespace QuizMate.Domain.Helpers
{
    public static class SlugProvider
    {
        public static string GenerateSlug(string title, string id) => $"{GenerateSlug(title)}-{id}";

        public static string GenerateSlug(string title)
        {
            string slug = RemoveDiacritics(title).ToLower().Trim().Replace(" ", "-");

            slug = Regex.Replace(slug, @"[^a-z0-9\s-]", string.Empty);

            slug = slug.Substring(0, slug.Length <= 100 ? slug.Length : 100)
                .Trim();

            return slug;
        }

        /// <summary>
        /// Keeps the base letter of accented Latin letters, so Vietnamese names such as "Lớp 10" give "lop-10" rather than
        /// losing the letter. "đ" is a letter of its own in Unicode, not "d" with a mark, so it is mapped by hand.
        /// </summary>
        private static string RemoveDiacritics(string text)
        {
            var decomposed = text.Replace('đ', 'd').Replace('Đ', 'D').Normalize(NormalizationForm.FormD);
            var builder = new StringBuilder(decomposed.Length);
            foreach (var character in decomposed)
            {
                if (CharUnicodeInfo.GetUnicodeCategory(character) != UnicodeCategory.NonSpacingMark)
                {
                    builder.Append(character);
                }
            }

            return builder.ToString().Normalize(NormalizationForm.FormC);
        }
    }
}
