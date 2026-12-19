import type { Metadata } from "next";
import ProjectControlManager from "@/components/features/Admin/ProjectControl/ProjectControlManager";

export const metadata: Metadata = { title: "Project control" };

export default function AdminProjectControlsPage() {
  return <ProjectControlManager />;
}
