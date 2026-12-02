import { AppShell } from "@/components/shell/app-shell";
import { requireWorkspace } from "@/lib/server/auth";
import { getVisitMap, getWorkspace } from "@/lib/server/queries";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { workspaceId } = await requireWorkspace();
  const [ws, visits] = await Promise.all([getWorkspace(workspaceId), getVisitMap(workspaceId)]);
  const visited = Object.values(visits).filter((v) => v.status === "VISITED").length;
  return (
    <AppShell members={ws.members} workspaceName={ws.name} visited={visited}>
      {children}
    </AppShell>
  );
}
