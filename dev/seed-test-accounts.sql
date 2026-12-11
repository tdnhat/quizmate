-- Local fixtures only. Initial password: Quizmate1!
BEGIN;
SELECT pg_advisory_xact_lock(145003, 12);

CREATE TEMP TABLE test_account (
  username text PRIMARY KEY,
  role text NOT NULL,
  persona text NOT NULL,
  password_hash text NOT NULL
) ON COMMIT DROP;

INSERT INTO test_account VALUES
  ('admin', 'Admin', 'Admin', 'AQAAAAIAAYagAAAAEPeTDYoiljI0m3mgbW/DMxvXvrjO/TCA5dn+o9+h1NS77AgPrvcAMMYIDAFofAcPPQ=='),
  ('user', 'User', 'Student', 'AQAAAAIAAYagAAAAEMgVYAlOcKjt4nlN7llbgqTqFvmQ9tKPpaIiq5IsE3CFDbAm10fCICIg5ydJbZq6CQ=='),
  ('student', 'Student', 'Student', 'AQAAAAIAAYagAAAAEH3UAsN2EAxifyD7ijCLK1ouWpSa69cnKSgBLzL0GbtDF/sXKpXuG1YxlIMzPLR4dQ=='),
  ('teacher', 'Teacher', 'Teacher', 'AQAAAAIAAYagAAAAEK/QbabKANAMyycIiCpNZfqBLoaAMAPWed/hVcNUnshaB+qYQJKUQ3T+2/ZgS1IUrA=='),
  ('parent', 'Parent', 'Parent', 'AQAAAAIAAYagAAAAEGK/S58I5l67FW/S6L2qivI8VKRsJqed6jcLXvNx1zjN2xjwe7TvFKmy7RGa47ExEg==');

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM test_account account
    LEFT JOIN "AspNetRoles" role ON role."Name" = account.role
    WHERE role."Id" IS NULL
  ) THEN
    RAISE EXCEPTION 'Expected QuizMate V2 roles are missing';
  END IF;
END $$;

CREATE TEMP TABLE created_test_account ON COMMIT DROP AS
WITH inserted AS (
  INSERT INTO "AspNetUsers" (
    "UserName", "NormalizedUserName", "Email", "NormalizedEmail", "DisplayName", "AvatarUrl",
    default_persona, is_managed_child, preferred_locale, "CreatedAt", "EmailConfirmed",
    "PasswordHash", "SecurityStamp", "ConcurrencyStamp", "PhoneNumberConfirmed",
    "TwoFactorEnabled", "LockoutEnabled", "AccessFailedCount"
  )
  SELECT account.username, upper(account.username),
         account.username || '@quizmate.test', upper(account.username || '@quizmate.test'),
         account.username, 'https://ui-avatars.com/api/?name=' || account.username,
         account.persona, false, 'en-US', transaction_timestamp(), false,
         account.password_hash, replace(gen_random_uuid()::text, '-', ''), gen_random_uuid()::text,
         false, false, true, 0
  FROM test_account account
  WHERE NOT EXISTS (
    SELECT 1 FROM "AspNetUsers" existing
    WHERE existing."NormalizedUserName" = upper(account.username)
       OR existing."NormalizedEmail" = upper(account.username || '@quizmate.test')
  )
  ON CONFLICT DO NOTHING
  RETURNING "Id", "UserName"
)
SELECT inserted."Id" AS user_id, account.role
FROM inserted
JOIN test_account account ON account.username = inserted."UserName";

INSERT INTO "AspNetUserRoles" ("UserId", "RoleId")
SELECT account.user_id, role."Id"
FROM created_test_account account
JOIN "AspNetRoles" role ON role."Name" IN ('User', account.role);

INSERT INTO student_profile (user_id, created_at, updated_at)
SELECT user_id, transaction_timestamp(), transaction_timestamp()
FROM created_test_account
WHERE role = 'Student';

INSERT INTO teacher_profile (user_id, created_at, updated_at)
SELECT user_id, transaction_timestamp(), transaction_timestamp()
FROM created_test_account
WHERE role = 'Teacher';

SELECT 'accounts_created=' || count(*) FROM created_test_account;
COMMIT;
