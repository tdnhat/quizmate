import { AxiosError } from "axios";
import { getQuizForEdit, getQuizPublishStatus, requestQuizPublish } from "@/api/quiz";
import WebSocketHubConnection, { MessageContentType } from "@/services/signalr/hubs/webSocketHub";
import { EditableQuiz, QuizPublishError, QuizPublishResult } from "@/types/quiz";
import { getLocalStorageItem } from "@/utils/local-storage";

const CONNECT_TIMEOUT_MS = 3_000;
/** Polling only covers a missed realtime notice, so it can be slow. */
const STATUS_POLL_INTERVAL_MS = 3_000;
const PUBLISH_TIMEOUT_MS = 120_000;

/** A publish the server rejected or that failed in the background. `errors` lists every validation problem. */
export class QuizPublishFailure extends Error {
    readonly errors: QuizPublishError[];

    constructor(message: string, errors: QuizPublishError[] = []) {
        super(message);
        this.name = "QuizPublishFailure";
        this.errors = errors;
    }
}

/** One line for a toast: the first problem, plus how many more the Studio would show. */
export const describePublishFailure = (error: unknown): string => {
    if (error instanceof QuizPublishFailure && error.errors.length > 0) {
        const [first, ...rest] = error.errors;
        const where = first.questionIndex == null ? "" : `Question ${first.questionIndex + 1}: `;
        return rest.length > 0
            ? `${where}${first.message} (${rest.length} more issue${rest.length === 1 ? "" : "s"})`
            : `${where}${first.message}`;
    }
    return error instanceof Error ? error.message : "Failed to publish quiz.";
};

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const withTimeout = <T>(promise: Promise<T>, ms: number) =>
    Promise.race([
        promise,
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), ms)),
    ]);

const toPublishFailure = (error: unknown): Error => {
    const axiosError = error as AxiosError<{ detail?: string; title?: string; errors?: QuizPublishError[] }>;
    const data = axiosError.response?.data;
    if (!data) {
        return error instanceof Error ? error : new Error("Failed to publish quiz.");
    }
    return new QuizPublishFailure(data.detail ?? data.title ?? "Failed to publish quiz.", data.errors ?? []);
};

/** Opens a realtime connection for the outcome notice; publishing still works without one. */
const connect = async (): Promise<WebSocketHubConnection | null> => {
    const token = getLocalStorageItem("token");
    if (!token) {
        return null;
    }
    const hub = new WebSocketHubConnection(token);
    try {
        await withTimeout(hub.start(), CONNECT_TIMEOUT_MS);
        return hub;
    } catch {
        await hub.stop().catch(() => undefined);
        return null;
    }
};

/**
 * Publishes a quiz: POST /publish validates and either publishes during the request (Succeeded) or queues a
 * background job (InProgress). The server pushes the outcome to this connection; the status endpoint is the
 * fallback when the notice is missed. Resolves with the refreshed quiz, or rejects with {@link QuizPublishFailure}.
 */
export const publishQuiz = async (
    quizId: number,
    expectedDraftVersion?: number | null
): Promise<EditableQuiz> => {
    const hub = await connect();
    // A notice can arrive before the POST returns, so keep every one until the tracking id is known.
    const notices = new Map<number, QuizPublishResult>();
    let onNotice: ((notice: QuizPublishResult) => void) | null = null;
    let settled = false;
    const receive = (notice: QuizPublishResult) => {
        notices.set(notice.trackingId, notice);
        onNotice?.(notice);
    };
    const offSucceeded = hub?.on<QuizPublishResult>(MessageContentType.QuizPublishSucceeded, receive);
    const offFailed = hub?.on<QuizPublishResult>(MessageContentType.QuizPublishFailed, receive);

    try {
        let accepted: QuizPublishResult;
        try {
            accepted = await requestQuizPublish(
                quizId,
                expectedDraftVersion,
                hub?.connectionId ? hub.requestHeaders() : undefined
            );
        } catch (error) {
            throw toPublishFailure(error);
        }

        let outcome = accepted;
        if (outcome.status === "InProgress") {
            const realtime = new Promise<QuizPublishResult>((resolve) => {
                const known = notices.get(accepted.trackingId);
                if (known) {
                    resolve(known);
                    return;
                }
                onNotice = (notice) => {
                    if (notice.trackingId === accepted.trackingId) {
                        resolve(notice);
                    }
                };
            });
            const polled = (async () => {
                const deadline = Date.now() + PUBLISH_TIMEOUT_MS;
                while (Date.now() < deadline) {
                    await delay(STATUS_POLL_INTERVAL_MS);
                    if (settled) {
                        return accepted;
                    }
                    const status = await getQuizPublishStatus(quizId, accepted.trackingId);
                    if (status.status !== "InProgress") {
                        return status;
                    }
                }
                throw new QuizPublishFailure(
                    "Publishing is still running. You will see the new version once it finishes."
                );
            })();
            outcome = await Promise.race([realtime, polled]);
        }

        if (outcome.status === "Failed") {
            throw new QuizPublishFailure(outcome.errorMessage ?? "Failed to publish quiz.");
        }
        return outcome.quiz ?? (await getQuizForEdit(quizId));
    } finally {
        settled = true;
        onNotice = null;
        offSucceeded?.();
        offFailed?.();
        await hub?.stop().catch(() => undefined);
    }
};
