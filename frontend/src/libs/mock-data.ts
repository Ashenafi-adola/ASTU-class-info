// Sample data for the dashboard until it is connected to the API.
import type { Announcement, Classroom, Course, Resource } from "./types";

export const MOCK_CLASSES: Classroom[] = [
  {
    id: "00000000-0000-4000-8000-000000000001",
    name: "Introduction to Computing",
    section: "A",
    academic_year: "2025/2026",
    semester: 1,
    status: "active",
    my_role: "student",
  },
  {
    id: "00000000-0000-4000-8000-000000000002",
    name: "Programming Fundamentals",
    section: "B",
    academic_year: "2025/2026",
    semester: 1,
    status: "active",
    my_role: "student",
  },
];

export const MOCK_COURSES: Course[] = [
  { id: "course-1", code: "CS101", name: "Introduction to Programming", lecturer_name: "Dr. Hana Bekele" },
  { id: "course-2", code: "MATH105", name: "Discrete Mathematics", lecturer_name: "Mr. Dawit Alemu" },
  { id: "course-3", code: "CS103", name: "Computer Systems", lecturer_name: null },
];

export const MOCK_ANNOUNCEMENTS: Announcement[] = [
  {
    id: "announcement-1",
    title: "Welcome to the new semester",
    content: "Check your course pages for the updated schedule and learning materials.",
    course: null,
    author_name: "ASTU Academic Office",
    created_at: "2026-01-12T09:00:00Z",
  },
  {
    id: "announcement-2",
    title: "Programming lab starts this week",
    content: "Bring your laptop and review the first two chapters before your lab session.",
    course: "course-1",
    author_name: "Dr. Hana Bekele",
    created_at: "2026-01-10T12:30:00Z",
  },
];

export const MOCK_RESOURCES: Resource[] = [
  {
    id: "resource-1",
    title: "Programming course notes",
    category: "Lecture notes",
    course: "course-1",
    files: [
      { id: "file-1", original_name: "Week 1 - Programming Basics.pdf", size_bytes: 842752 },
      { id: "file-2", original_name: "Week 2 - Variables and Types.pdf", size_bytes: 1204224 },
    ],
  },
  {
    id: "resource-2",
    title: "Semester schedule",
    category: "Schedule",
    course: null,
    files: [{ id: "file-3", original_name: "ASTU Semester Schedule.pdf", size_bytes: 512000 }],
  },
];
