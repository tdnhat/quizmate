using System.Linq.Expressions;
using System.Reflection;
using Microsoft.EntityFrameworkCore.Query;
using Microsoft.EntityFrameworkCore.Query.SqlExpressions;
using Npgsql.EntityFrameworkCore.PostgreSQL.Query;
using Npgsql.EntityFrameworkCore.PostgreSQL.Query.Internal;

namespace QuizMate.Infrastructure.Data.Translators
{
    /// <summary>
    /// Translates <see cref="string.Contains(string)"/>, <see cref="string.StartsWith(string)"/>, and
    /// <see cref="string.EndsWith(string)"/> into PostgreSQL <c>ILIKE ... ESCAPE '\'</c>, escaping
    /// <c>\</c>, <c>%</c>, and <c>_</c> in SQL so user search input cannot inject LIKE wildcards.
    /// </summary>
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

#pragma warning disable EF1001 // Internal EF Core Npgsql visitor extended to run ILIKE before NpgsqlSqlTranslatingExpressionVisitor.TryTranslateStartsEndsWithContains.
    public sealed class CaseInsensitiveSqlTranslatingExpressionVisitorFactory
        : NpgsqlSqlTranslatingExpressionVisitorFactory
    {
        private readonly RelationalSqlTranslatingExpressionVisitorDependencies _dependencies;

        public CaseInsensitiveSqlTranslatingExpressionVisitorFactory(RelationalSqlTranslatingExpressionVisitorDependencies dependencies)
            : base(dependencies)
        {
            _dependencies = dependencies;
        }

        public override RelationalSqlTranslatingExpressionVisitor Create(
            QueryCompilationContext queryCompilationContext,
            QueryableMethodTranslatingExpressionVisitor queryableMethodTranslatingExpressionVisitor)
            => new CaseInsensitiveSqlTranslatingExpressionVisitor(
                _dependencies,
                queryCompilationContext,
                queryableMethodTranslatingExpressionVisitor);

        private sealed class CaseInsensitiveSqlTranslatingExpressionVisitor(
            RelationalSqlTranslatingExpressionVisitorDependencies dependencies,
            QueryCompilationContext queryCompilationContext,
            QueryableMethodTranslatingExpressionVisitor queryableMethodTranslatingExpressionVisitor)
            : NpgsqlSqlTranslatingExpressionVisitor(
                dependencies,
                queryCompilationContext,
                queryableMethodTranslatingExpressionVisitor)
        {
            private readonly CaseInsensitiveMethodCallTranslator _translator =
                new((NpgsqlSqlExpressionFactory)dependencies.SqlExpressionFactory);

            protected override Expression VisitMethodCall(MethodCallExpression methodCallExpression)
            {
                if (methodCallExpression.Object is { Type: var objectType }
                    && objectType == typeof(string)
                    && methodCallExpression.Arguments.Count == 1
                    && _translator.CanTranslate(methodCallExpression.Method)
                    && Visit(methodCallExpression.Object) is SqlExpression instance
                    && Visit(methodCallExpression.Arguments[0]) is SqlExpression argument
                    && _translator.Translate(instance, methodCallExpression.Method, argument) is { } translated)
                {
                    return translated;
                }

                return base.VisitMethodCall(methodCallExpression);
            }
        }
    }
#pragma warning restore EF1001
}
