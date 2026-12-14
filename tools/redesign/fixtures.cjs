// Local, synthetic responses. Never forward a miss to the API.
const createdAt = "2026-12-01T00:00:00Z";
const teacher = {
  id: 1,
  displayName: "Minh Anh",
  userName: "minhanh",
  avatarUrl: "",
  role: "Admin",
  personas: ["Teacher", "Student", "Parent", "Admin"],
  defaultPersona: "Teacher",
  createdAt,
};
const student = {
  ...teacher,
  id: 2,
  displayName: "Thanh An",
  role: "Student",
  personas: ["Student"],
  defaultPersona: "Student",
};
const subject = {
  id: 1,
  name: "Địa lý",
  slug: "dia-ly",
  gradeName: "Grade 10",
  gradeId: 1,
  topicCount: 5,
  colorPreset: "Blue",
  isActive: true,
  educationStage: "UpperSecondary",
  curriculumId: null,
  createdAt,
};
const questions = ["Việt Nam", "Nhật Bản", "Thái Lan"].map((country, i) => ({
  id: i + 1,
  text: "Thủ đô của " + country + " là thành phố nào?",
  questionType: "SingleChoice",
  contentFormat: "PlainText",
  points: 10,
  timeLimitSeconds: null,
  matchOptions: [],
  answers: ["Hà Nội", "Tokyo", "Bangkok", "Seoul"].map((text, j) => ({
    id: 10 * (i + 1) + j,
    text,
  })),
}));
const quiz = {
  id: 3,
  title: "QA Dogfood – Thủ đô các nước",
  slug: "thu-do",
  description: "Ôn tập địa lý châu Á",
  createdAt,
  publishedAt: createdAt,
  publishedId: 5,
  timeMinutes: 0,
  questionCount: 3,
  difficulty: "Beginner",
  passingScore: 70,
  isPublic: true,
  status: "Published",
  rating: 4.5,
  completions: 12,
  educationStage: subject.educationStage,
  subjectId: 1,
  subjectName: subject.name,
  subjectSlug: subject.slug,
  owner: teacher,
  tags: ["Geography"],
  questions,
};
const graded = {
  ...quiz,
  questions: questions.map((q, i) => ({
    ...q,
    answers: q.answers.map((a, j) => ({ ...a, isCorrect: i === j })),
  })),
};
const result = {
  id: 1,
  userId: 2,
  studentDisplayName: student.displayName,
  quiz: graded,
  source: "Quiz",
  assignmentId: null,
  score: 20,
  maxScore: 30,
  correctAnswersCount: 2,
  incorrectAnswersCount: 1,
  unansweredCount: 0,
  isPassed: false,
  passRate: 2 / 3,
  attemptedAt: createdAt,
  timeTaken: 35,
  answersRevealed: true,
  resultAnswers: questions.map((q, i) => ({
    id: i + 1,
    resultId: 1,
    questionId: q.id,
    answerId: q.answers[[0, 1, 0][i]].id,
    submittedPayload: "{}",
    isCorrect: i !== 2,
    earnedPoints: i === 2 ? 0 : 10,
  })),
};
const room = {
  id: 1,
  name: "Địa lý 10A",
  teacherId: 1,
  teacherDisplayName: teacher.displayName,
  joinCode: "ABC123",
  membershipStatus: "Active",
  activeMemberCount: 1,
  pendingMemberCount: 0,
  groupCount: 0,
  subjectId: 1,
  subjectName: subject.name,
  createdAt,
};
const assignment = {
  id: 1,
  title: "Ôn tập giữa kỳ",
  classroomId: 1,
  classroomName: room.name,
  quizId: 3,
  publishedId: 5,
  quizTitle: quiz.title,
  createdById: 1,
  targetType: "WholeClass",
  targetStudentIds: [],
  mode: "Practice",
  status: "Published",
  startAt: null,
  dueAt: "2026-12-14T11:00:00Z",
  maxAttempts: null,
  myAttemptCount: 0,
  myLatestResultId: null,
  canManage: true,
  submissionCount: 0,
  createdAt,
};
const session = {
  id: 1,
  quizId: 3,
  quizTitle: quiz.title,
  hostId: 1,
  hostName: teacher.displayName,
  status: "Waiting",
  joinCode: "123456",
  createdAt,
  participants: [],
  currentQuestionIndex: -1,
};
const topics = ["Đông Á", "Đông Nam Á", "Tây Á", "Nam Á", "Trung Á"].map(
  (topicName, i) => ({ topicId: i + 1, topicName, averageMastery: i * 20 }),
);
const heatmap = {
  topics,
  weakestTopics: [],
  students: [
    {
      studentId: 2,
      displayName: student.displayName,
      cells: topics.map((t) => ({
        ...t,
        masteryScore: t.averageMastery,
        totalAttempted: 5,
      })),
    },
  ],
};
const report = {
  sessionId: 1,
  quizId: 3,
  publishedId: 5,
  quizTitle: quiz.title,
  status: "Completed",
  startedAt: createdAt,
  completedAt: "2026-12-01T00:05:00Z",
  totalParticipants: 3,
  completedParticipants: 3,
  totalQuestionCount: 3,
  openedQuestionCount: 3,
  questions: questions.map((q, index) => ({
    ...q,
    questionId: q.id,
    index,
    hasAnswerBreakdown: true,
    answers: q.answers.map((a, i) => ({
      answerId: a.id,
      text: a.text,
      index: i,
      isCorrect: i === index,
      selectionCount: i === index ? 3 - index : i === 0 ? index : 0,
    })),
    correctCount: 3 - index,
    incorrectCount: index,
    unansweredCount: 0,
    mostCommonWrongAnswer: null,
  })),
};
const choices = (...texts) => texts.map(([id, text]) => ({ id, text }));
const games = [
  {
    game: "recall",
    prompt: "Thủ đô của Việt Nam là ___.",
    slots: 1,
    steps: [],
    choices: choices([2, "Đà Nẵng"], [0, "Hà Nội"], [1, "Huế"]),
    key: [0],
    explanation: "Hà Nội là thủ đô của Việt Nam, nằm bên sông Hồng.",
  },
  {
    game: "odd",
    prompt: "Thành phố nào không thuộc Đông Nam Á?",
    slots: 1,
    steps: [],
    choices: choices(
      [3, "Jakarta"],
      [0, "Hà Nội"],
      [2, "Tokyo"],
      [1, "Bangkok"],
    ),
    key: [2],
    explanation: "Tokyo là thủ đô của Nhật Bản, thuộc Đông Á.",
  },
  {
    game: "build",
    prompt: "Xếp các thành phố từ Bắc vào Nam.",
    slots: 3,
    steps: [],
    choices: choices(
      [1, "Huế"],
      [3, "Bangkok"],
      [2, "TP. Hồ Chí Minh"],
      [0, "Hà Nội"],
    ),
    key: [0, 1, 2],
    explanation:
      "Hà Nội ở miền Bắc, Huế ở miền Trung và TP. Hồ Chí Minh ở miền Nam.",
  },
  {
    game: "repair",
    prompt: "Which step needs correcting?",
    slots: 2,
    steps: ["Việt Nam nằm ở Đông Nam Á.", "Thủ đô của Việt Nam là Huế."],
    choices: choices(
      [1, "Thủ đô của Việt Nam là Đà Nẵng."],
      [0, "Thủ đô của Việt Nam là Hà Nội."],
    ),
    key: [1, 0],
    explanation: "Huế là kinh đô cũ. Thủ đô hiện nay là Hà Nội.",
  },
];
// Eight turns; the first `answered` are checked, and `wrong` lists positions answered with the first other choice.
function arcadeTurns(answered, wrong = []) {
  return [...games, ...games].map(({ key, explanation, ...turn }, position) => {
    const miss = turn.choices.find((c) => !key.includes(c.id))?.id;
    const answer = wrong.includes(position)
      ? turn.game === "repair"
        ? [0, key[1]]
        : [miss, ...key.slice(1)]
      : key;
    const feedback = {
      position,
      answer,
      correct: !wrong.includes(position),
      solution: key,
      explanation,
    };
    return {
      position,
      isRetry: false,
      ...turn,
      feedback: position < answered ? feedback : null,
    };
  });
}
const arcadeTopic = {
  id: 1,
  name: "Đông Nam Á",
  subject: subject.name,
  grade: subject.gradeName,
  challengeCount: 8,
  reviewCount: 1,
  lastPlayedAt: "2026-12-12T08:00:00Z",
  activeSessionId: 2,
};
const arcadeTopics = [
  arcadeTopic,
  {
    ...arcadeTopic,
    id: 2,
    name: "Đông Á",
    reviewCount: 0,
    activeSessionId: null,
  },
  {
    ...arcadeTopic,
    id: 3,
    name: "Tây Á",
    reviewCount: 0,
    lastPlayedAt: null,
    activeSessionId: null,
  },
];
const arcadeSession = (id, answered, wrong) => ({
  id,
  topicId: 1,
  review: false,
  startedAt: "2026-12-13T03:50:00Z",
  finishedAt: null,
  items: arcadeTurns(answered, wrong),
});
const finished = (id, topicId, firstCorrect, corrected) => ({
  id,
  topicId,
  finishedAt: "2026-12-12T08:00:00Z",
  total: 8,
  firstCorrect,
  corrected,
});
const page = (...items) => ({
  items,
  totalCount: items.length,
  page: 1,
  pageSize: 12,
});
const data = {
  "quizzes/3": quiz,
  "quizzes/3/reviews/summary": {
    quizId: 3,
    averageRating: 0,
    reviewCount: 0,
    ratingCounts: [],
  },
  "family/children": [],
  "family/parents": [],
  "analytics/skill-map/mine": {
    studentId: 2,
    hasAttempts: false,
    hasPendingAnalytics: false,
    overallMastery: 0,
    strengths: [],
    weaknesses: [],
    items: [],
  },
  "analytics/mistakes/mine": page(),
  "quizzes/3/draft": graded,
  "quizzes/3/reviews": page(),
  "quizzes/3/leaderboard": [],
  quizzes: page(quiz),
  "quizzes/mine": page(quiz),
  "quizzes/management": page(quiz),
  "saved-quizzes": page(),
  "saved-quizzes/3/status": false,
  subjects: page(subject),
  "subjects/1": subject,
  "subjects/by-slug/dia-ly": subject,
  "quizzes/by-subject-slug/dia-ly": page(),
  "subjects/1/topics": [],
  curriculums: [],
  "quiz-sessions": 1,
  "quiz-sessions/1": session,
  "quiz-sessions/by-join-code/123456": session,
  "quiz-sessions/mine": [session],
  "quiz-sessions/1/report": report,
  "quiz-sessions/1/results": {
    ...report,
    participants: [1, 2, 3].map((rank) => ({
      rank,
      participantId: rank,
      userId: rank + 1,
      username: "Student " + rank,
      score: 40 - 10 * rank,
      isActive: true,
      isGuest: false,
    })),
    topParticipants: [],
  },
  "classrooms/1": room,
  "classrooms/teaching": page(room),
  "classrooms/enrolled": page(room),
  "classrooms/1/groups": [],
  "classrooms/1/members": [
    {
      ...student,
      id: 1,
      classroomId: 1,
      studentId: student.id,
      status: "Active",
      joinedAt: createdAt,
    },
  ],
  "classrooms/1/heatmap": heatmap,
  "assignments/mine": page({ ...assignment, canManage: false }),
  "classrooms/1/assignments": page(assignment),
  "assignments/1": assignment,
  "assignments/1/submissions": [],
  "assignments/1/take": quiz,
  "arcade/topics": arcadeTopics,
  "arcade/topics/1": arcadeTopic,
  "arcade/sessions/1": arcadeSession(1, 1, [0]),
  "arcade/sessions/2": arcadeSession(2, 1),
  "arcade/sessions/3": arcadeSession(3, 2),
  "arcade/sessions/4": arcadeSession(4, 3),
  "arcade/sessions/1/summary": {
    ...finished(1, 1, 6, 1),
    remaining: 1,
    mistakes: arcadeTurns(2, [0, 1]).slice(0, 2),
    correctedPositions: [0],
  },
  "arcade/history": page(finished(1, 1, 6, 1), finished(5, 2, 8, 0)),
  "question-bank": page(),
  "results/1": result,
  "results/mine": page(result),
  results: page(result),
};
module.exports = function fixture(path, method, id) {
  const user =
    ["R08", "R16", "R18", "R20", "R29", "R31"].includes(id) || id >= "R41"
      ? student
      : teacher;
  if (path === "auth/me") return user;
  if (path === "assignments/1" && id === "R20")
    return { ...assignment, canManage: false };
  if (method === "POST" && path === "results") return 1;
  return Object.hasOwn(data, path) ? data[path] : undefined;
};
