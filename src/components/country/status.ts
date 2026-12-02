export type VisitStatus = "DREAM" | "PLANNED" | "VISITED";
export const STATUS_META: Record<VisitStatus | "NONE", { label: string; color: string; text: string }> = {
  VISITED: { label: "Visited", color: "#C7A66A", text: "#101C2C" },
  PLANNED: { label: "Planned", color: "#2F5E80", text: "#FFFFFF" },
  DREAM: { label: "Dream destination", color: "#78917D", text: "#FFFFFF" },
  NONE: { label: "Not planned", color: "#D3D0C8", text: "#101C2C" },
};
