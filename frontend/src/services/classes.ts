// backend/apps/classes and apps/universities
import { api } from "@/libs/http";
import type { Classroom, Department, Page } from "@/types";

export const listClasses = () => api<Page<Classroom>>("classes/");
export const createClass = (values: Record<string, string>) => api("classes/", values);
export const joinClass = (values: Record<string, string>) => api("classes/join/", values);
export const listDepartments = () => api<Department[]>("universities/departments/");
