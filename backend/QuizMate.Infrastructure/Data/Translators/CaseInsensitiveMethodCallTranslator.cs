using System.Reflection;
using Microsoft.EntityFrameworkCore.Query.SqlExpressions;
using Npgsql.EntityFrameworkCore.PostgreSQL.Query;

namespace QuizMate.Infrastructure.Data.Translators
{
    /// <summary>Translates string searches to PostgreSQL ILIKE, escaping wildcard characters in the input.</summary>
    public sealed class CaseInsensitiveMethodCallTranslator(NpgsqlSqlExpressionFactory sql)
    {
        private static readonly MethodInfo StringContains =
            typeof(string).GetMethod(nameof(string.Contains), [typeof(string)])!;

        private static readonly MethodInfo StringStartsWith =
            typeof(string).GetMethod(nameof(string.StartsWith), [typeof(string)])!;

        private static readonly MethodInfo StringEndsWith =
            typeof(string).GetMethod(nameof(string.EndsWith), [typeof(string)])!;

        public bool CanTranslate(MethodInfo method) =>
            method == StringContains || method == StringStartsWith || method == StringEndsWith;

        public SqlExpression? Translate(SqlExpression instance, MethodInfo method, SqlExpression argument)
        {
            if (instance.Type != typeof(string))
            {
                return null;
            }

            if (method == StringContains)
            {
                return BuildILike(instance, argument, "%", "%");
            }

            if (method == StringStartsWith)
            {
                return BuildILike(instance, argument, null, "%");
            }

            if (method == StringEndsWith)
            {
                return BuildILike(instance, argument, "%", null);
            }

            return null;
        }

        private SqlExpression BuildILike(SqlExpression match, SqlExpression value, string? prefix, string? suffix)
        {
            var pattern = EscapeLikeValue(match, value);
            if (prefix != null)
            {
                pattern = sql.Add(sql.Constant(prefix), pattern);
            }
            if (suffix != null)
            {
                pattern = sql.Add(pattern, sql.Constant(suffix));
            }

            return sql.ILike(match, pattern, sql.Constant(@"\"));
        }

        private SqlExpression EscapeLikeValue(SqlExpression match, SqlExpression value)
        {
            var stringTypeMapping = match.TypeMapping ?? value.TypeMapping;

            SqlExpression ReplaceCall(SqlExpression input, string from, string to) =>
                sql.Function(
                    "replace",
                    [input, sql.Constant(from), sql.Constant(to)],
                    nullable: true,
                    argumentsPropagateNullability: [true, false, false],
                    returnType: typeof(string),
                    typeMapping: stringTypeMapping);

            // Order matters: backslash MUST be escaped first so escaped '%' and '_' are not double-escaped.
            var step1 = ReplaceCall(value, "\\", "\\\\");
            var step2 = ReplaceCall(step1, "%", "\\%");
            return ReplaceCall(step2, "_", "\\_");
        }
    }
}
