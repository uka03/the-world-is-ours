import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/server/auth";

export default async function Root() {
  redirect((await getCurrentUser()) ? "/overview" : "/login");
}
