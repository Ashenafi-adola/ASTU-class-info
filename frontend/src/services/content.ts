// backend/apps/courses, apps/announcements and apps/resources
import { api } from "@/libs/http";
import type { Announcement, Course, Page, Resource } from "@/types";

export const listCourses = (room: string) => api<Course[]>(`courses/${room}/`);
export const listAnnouncements = (room: string, q = "") =>
  api<Page<Announcement>>(`announcements/${room}/?q=${encodeURIComponent(q)}`);
export const listResources = (room: string, q = "") =>
  api<Page<Resource>>(`resources/${room}/?q=${encodeURIComponent(q)}`);
export const getFileUrl = (room: string, file: string) =>
  api<{ url: string }>(`resources/${room}/files/${file}/url/`);
