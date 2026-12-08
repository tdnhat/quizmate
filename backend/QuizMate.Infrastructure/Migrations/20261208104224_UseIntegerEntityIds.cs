using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace QuizMate.Infrastructure.Migrations
{
    public partial class UseIntegerEntityIds : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                """
                -- Lock the legacy schema while ID mappings and rebuilt constraints are in use.
                LOCK TABLE "Answers", "AspNetRoleClaims", "AspNetRoles", "AspNetUserClaims",
                    "AspNetUserLogins", "AspNetUserRoles", "AspNetUsers", "AspNetUserTokens",
                    "Categories", "Questions", "QuizSessionAnswers", "QuizSessionParticipants",
                    "QuizSessions", "Quizzes", "ResultAnswers", "Results", "SavedQuizzes"
                    IN ACCESS EXCLUSIVE MODE;

                CREATE TEMP TABLE quizmate_id_map (
                    entity text NOT NULL,
                    old_id text NOT NULL,
                    new_id integer NOT NULL,
                    PRIMARY KEY (entity, old_id),
                    UNIQUE (entity, new_id)
                ) ON COMMIT DROP;

                -- Reserve the model's stable seed IDs even when a legacy seed row has been deleted.
                INSERT INTO quizmate_id_map VALUES
                        ('Categories', 'programming', 1),
                        ('Categories', 'computer_science', 2),
                        ('Categories', 'mathematics', 3),
                        ('Categories', 'science', 4),
                        ('Categories', 'history', 5),
                        ('Categories', 'web_dev', 6),
                        ('Categories', 'data_science', 7),
                        ('Categories', 'ai', 8),
                        ('Categories', 'mobile_dev', 9),
                        ('Categories', 'cybersecurity', 10),
                        ('Categories', 'business', 11),
                        ('Categories', 'finance', 12),
                        ('Categories', 'marketing', 13),
                        ('Categories', 'entrepreneurship', 14),
                        ('Categories', 'movies_tv', 15),
                        ('Categories', 'music', 16),
                        ('Categories', 'gaming', 17),
                        ('Categories', 'sports', 18),
                        ('Categories', 'general_knowledge', 19),
                        ('Categories', 'languages', 20),
                        ('Categories', 'geography', 21),
                        ('Categories', 'food_cooking', 22),
                        ('Categories', 'art_design', 23),
                        ('Categories', 'literature', 24),
                        ('AspNetRoles', '74eccc03-ef02-4605-ad85-d5c5606d05eb', 1),
                        ('AspNetRoles', '32fd3c82-b60a-431d-9be8-34d467693e59', 2);

                CREATE TEMP TABLE quizmate_key_tables (entity text PRIMARY KEY) ON COMMIT DROP;
                INSERT INTO quizmate_key_tables VALUES
                    ('Answers'), ('AspNetRoles'), ('AspNetUsers'), ('Categories'), ('Questions'),
                    ('QuizSessionAnswers'), ('QuizSessionParticipants'), ('QuizSessions'),
                    ('Quizzes'), ('ResultAnswers'), ('Results'), ('SavedQuizzes');

                DO $mapping$
                DECLARE
                    target record;
                    reserved integer;
                BEGIN
                    FOR target IN SELECT entity FROM quizmate_key_tables ORDER BY entity LOOP
                        SELECT COALESCE(MAX(new_id), 0) INTO reserved
                            FROM quizmate_id_map WHERE entity = target.entity;
                        EXECUTE format(
                            'INSERT INTO quizmate_id_map
                             SELECT $1, legacy."Id", ($2 + row_number() OVER (ORDER BY legacy."Id" COLLATE "C"))::integer
                             FROM %I legacy
                             WHERE NOT EXISTS (
                                 SELECT 1 FROM quizmate_id_map map WHERE map.entity = $1 AND map.old_id = legacy."Id"
                             )', target.entity)
                        USING target.entity, reserved;
                    END LOOP;
                END $mapping$;

                CREATE FUNCTION pg_temp.quizmate_convert_id(entity_name text, legacy_id text)
                RETURNS integer LANGUAGE plpgsql STABLE STRICT AS $convert$
                DECLARE mapped_id integer;
                BEGIN
                    SELECT new_id INTO mapped_id FROM quizmate_id_map
                        WHERE entity = entity_name AND old_id = legacy_id;
                    IF NOT FOUND THEN
                        RAISE EXCEPTION 'A legacy reference to % has no ID mapping', entity_name;
                    END IF;
                    RETURN mapped_id;
                END $convert$;

                CREATE TEMP TABLE quizmate_foreign_keys ON COMMIT DROP AS
                    SELECT conrelid::regclass AS source_table, confrelid::regclass AS target_table,
                        conname AS fk_name, pg_get_constraintdef(pg_constraint.oid) AS definition,
                        source_column.attname AS source_column, target_table.relname AS target_entity
                    FROM pg_constraint
                    JOIN pg_class target_table ON target_table.oid = confrelid
                    JOIN pg_attribute source_column ON source_column.attrelid = conrelid AND source_column.attnum = conkey[1]
                    WHERE contype = 'f' AND confrelid IN (
                        SELECT to_regclass(quote_ident(entity)) FROM quizmate_key_tables
                    );

                DO $rewrite$
                DECLARE
                    reference record;
                    target record;
                    next_id bigint;
                BEGIN
                    FOR reference IN SELECT * FROM quizmate_foreign_keys LOOP
                        EXECUTE format('ALTER TABLE %s DROP CONSTRAINT %I', reference.source_table, reference.fk_name);
                    END LOOP;

                    -- QuizSessionId on the answer is a logical reference without a database FK.
                    ALTER TABLE "QuizSessionAnswers" ALTER COLUMN "QuizSessionId" TYPE integer
                        USING pg_temp.quizmate_convert_id('QuizSessions', "QuizSessionId");

                    FOR reference IN SELECT DISTINCT source_table, source_column, target_entity FROM quizmate_foreign_keys LOOP
                        EXECUTE format('ALTER TABLE %s ALTER COLUMN %I TYPE integer USING pg_temp.quizmate_convert_id(%L, %I)',
                            reference.source_table, reference.source_column, reference.target_entity, reference.source_column);
                    END LOOP;

                    FOR target IN SELECT entity FROM quizmate_key_tables ORDER BY entity LOOP
                        SELECT COALESCE(MAX(new_id), 0)::bigint + 1 INTO next_id
                            FROM quizmate_id_map WHERE entity = target.entity;
                        EXECUTE format('ALTER TABLE %I ALTER COLUMN "Id" TYPE integer USING pg_temp.quizmate_convert_id(%L, "Id")',
                            target.entity, target.entity);
                        EXECUTE format('ALTER TABLE %I ALTER COLUMN "Id" ADD GENERATED BY DEFAULT AS IDENTITY (START WITH %s)',
                            target.entity, next_id);
                    END LOOP;

                    FOR reference IN SELECT * FROM quizmate_foreign_keys LOOP
                        EXECUTE format('ALTER TABLE %s ADD CONSTRAINT %I %s', reference.source_table, reference.fk_name, reference.definition);
                    END LOOP;
                END $rewrite$;

                DROP FUNCTION pg_temp.quizmate_convert_id(text, text);
                """);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            throw new System.NotSupportedException("Restore the pre-migration backup to recover the original string IDs.");
        }
    }
}
