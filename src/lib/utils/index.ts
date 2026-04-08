import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export * from "@/lib/utils/project-template";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
