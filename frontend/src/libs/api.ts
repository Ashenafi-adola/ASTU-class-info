import { ApiError, buildQueryString, extractApiError, parseJson, toFieldErrors, type QueryValue } from "./api-core";
import { upload } from "./direct";
import { invalidateQuery } from "./query-cache";
import type {
    Announcement, Classroom, Report, Unrepresented, Course, Department, Member, Message, Notice, Page, Resource,
    UserRegistrationData,
} from "./types";

export { ApiError } from "./api-core";

/**
 * Browser API client. Every call goes to our own `/api/proxy/...` route, which adds
 * the token on the server from the httpOnly session cookie.
 */
const PROXY_BASE = "/api/proxy";

export type Filters = { q?: string; course?: string; category?: string };

interface RequestOptions {
    method?: "GET" | "POST" | "PATCH" | "DELETE";
    /** FormData is sent as-is; any other object is sent as JSON. */
    body?: FormData | object;
    query?: Record<string, QueryValue>;
}

let redirectingToSignin = false;

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const { body, query, method = body === undefined ? "GET" : "POST" } = options;
    const headers = new Headers();
    let requestBody: BodyInit | undefined;
    if (body instanceof FormData) {
        requestBody = body;
    } else if (body !== undefined) {
        headers.set("Content-Type", "application/json");
        requestBody = JSON.stringify(body);
    }

    const res = await fetch(`${PROXY_BASE}${path.replace(/\/+$/, "")}${buildQueryString(query)}`, {
        method, headers, body: requestBody, credentials: "same-origin",
    });
    const data = await parseJson(res);

    if (!res.ok) {
        if (res.status === 401 && !redirectingToSignin) {
            redirectingToSignin = true;
            // A full reload is intended: it clears the previous page's state.
            // eslint-disable-next-line @next/next/no-location-assign-relative-destination
            window.location.assign("/");
        }
        throw new ApiError(extractApiError(data), res.status, toFieldErrors(data));
    }
    return data as T;
}

/** Runs a change, then marks the cached lists it affects as stale. */
async function mutate<T>(stale: string, path: string, options: RequestOptions): Promise<T> {
    const result = await request<T>(path, options);
    invalidateQuery(stale);
    return result;
}

/* Accounts (backend/apps/accounts). Login and logout are in libs/auth. */
type Detail = { detail: string };
export const register = (body: UserRegistrationData) => request<Detail>("/accounts/register", { body });
export const verifyEmail = (token: string) => request<Detail>("/accounts/verify-email", { body: { token } });
export const requestPasswordReset = (body: object) => request<Detail>("/accounts/password-reset", { body });
export const confirmPasswordReset = (body: object) =>
    request<Detail>("/accounts/password-reset/confirm", { body });

export const updateProfile = (body: object) =>
    request<unknown>("/accounts/me", { method: "PATCH", body });
export const uploadPicture = (body: FormData) => upload<null>("/accounts/me/picture/", body);

/* Classes and universities */
export const listClasses = () => request<Page<Classroom>>("/classes");
export const createClass = (body: object) => mutate<Classroom>("classes", "/classes", { body });
export const joinClass = (body: object) => mutate<Classroom>("classes", "/classes/join", { body });
export const leaveClass = (room: string) => mutate<null>("classes", `/classes/${room}/leave`, { body: {} });
export const createClassCode = (room: string) =>
    request<{ code: string }>(`/classes/${room}/code`, { body: {} });
export const listMembers = (room: string) => request<Member[]>(`/classes/${room}/members`);
export const memberAction = (room: string, member: string, action: string) =>
    mutate(`members:${room}`, `/classes/${room}/members/${member}/${action}`, { body: {} });
export const listDepartments = () => request<Department[]>("/universities/departments");

/* Courses, announcements and resources */
export const listCourses = (room: string) => request<Course[]>(`/courses/${room}`);
export const createCourse = (room: string, body: object) =>
    mutate(`courses:${room}`, `/courses/${room}`, { body });
export const inviteLecturer = (room: string, course: string) =>
    request<{ code: string }>(`/courses/${room}/${course}/lecturer`, { body: {} });
export const removeLecturer = (room: string, course: string) =>
    mutate(`courses:${room}`, `/courses/${room}/${course}/lecturer`, { method: "DELETE" });
export const listAnnouncements = (room: string, query?: Filters & { page?: number }) =>
    request<Page<Announcement>>(`/announcements/${room}`, { query });
export const createAnnouncement = (room: string, body: object) =>
    mutate(`announcements:${room}`, `/announcements/${room}`, { body });
export const listResources = (room: string, query?: Filters & { page?: number }) =>
    request<Page<Resource>>(`/resources/${room}`, { query });
export const searchCourses = (room: string, q: string) =>
    request<Course[]>(`/courses/${room}`, { query: { q } });
export async function uploadResource(room: string, body: FormData) {
    await upload(`/resources/${room}/`, body);
    invalidateQuery(`resources:${room}`);
}

export const getFileUrl = (room: string, file: string) =>
    request<{ url: string }>(`/resources/${room}/files/${file}/url`);

const content = (kind: "announcements" | "resources", room: string, id: string) =>
    `/${kind}/${room}/${id}`;
export const editContent = (kind: "announcements" | "resources", room: string, id: string, body: object) =>
    mutate(`${kind}:${room}`, content(kind, room, id), { method: "PATCH", body });
export const deleteContent = (kind: "announcements" | "resources", room: string, id: string) =>
    mutate(`${kind}:${room}`, content(kind, room, id), { method: "DELETE" });
export const revokeClassCode = (room: string) =>
    request<null>(`/classes/${room}/code`, { method: "DELETE" });
export const listRepresentatives = (room: string) =>
    request<{ id: string; full_name: string }[]>(`/classes/${room}/representatives`);
export const editMessage = (room: string, id: string, body: string) =>
    request<Message>(`/discussions/${room}/messages/${id}`, { method: "PATCH", body: { content: body } });

/* Discussions */
export const listMessages = (room: string, page?: number) =>
    request<Page<Message>>(`/discussions/${room}/messages`, { query: { page } });
export const sendMessage = (room: string, body: FormData) =>
    body.has("files")
        ? upload<Message>(`/discussions/${room}/messages/`, body)
        : request<Message>(`/discussions/${room}/messages`, { body });
export const deleteMessage = (room: string, id: string) =>
    request<null>(`/discussions/${room}/messages/${id}`, { method: "DELETE" });
export const getAttachmentUrl = (room: string, file: string) =>
    request<{ url: string }>(`/discussions/${room}/attachments/${file}/url`);

/* Reports */
export const createReport = (body: object) => request<Report>("/reports", { body });
export const listClassReports = (room: string) => request<Report[]>(`/reports/class/${room}`);
export const listReportQueue = (restorable?: boolean) =>
    request<Page<Report>>("/reports/queue", { query: { restorable: restorable ? 1 : undefined } });
export const getReport = (id: string) => request<Report>(`/reports/${id}`);
export const reviewReport = (id: string, action: string) =>
    mutate("reports", `/reports/${id}/review`, { body: { action } });
export const listUnrepresented = () => request<Unrepresented[]>("/classes/without-representative");
export const appointRepresentative = (room: string, member_id: string) =>
    mutate("reports", `/classes/${room}/representative`, { body: { member_id } });

/* Notifications */
export const listNotifications = () => request<Page<Notice>>("/notifications");
export const countUnread = () => request<{ count: number }>("/notifications/unread");
export const markNotificationsRead = () => mutate("notifications", "/notifications/read", { body: {} });
export const getTelegramStatus = () => request<{ connected: boolean }>("/notifications/telegram");
export const connectTelegram = () => request<{ url: string }>("/notifications/telegram", { body: {} });
