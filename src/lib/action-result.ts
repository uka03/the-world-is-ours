export type ActionResult = { ok: boolean; error?: string; id?: string };
export const ok = (id?: string): ActionResult => ({ ok: true, id });
export const fail = (error: string): ActionResult => ({ ok: false, error });
