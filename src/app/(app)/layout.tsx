import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { getDailyDocLimit, getMaxFileMb } from "@/lib/constants";
import { getDb } from "@/lib/db";
import { toUserPublic } from "@/lib/dto";
import { resumeProcessingForUser } from "@/lib/processor";
import { getCurrentUser } from "@/lib/profile";
import { normalizeUsage } from "@/lib/profiles";
import { countDueReviews } from "@/lib/stats";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/bat-dau");

  const db = getDb();
  normalizeUsage(user);
  resumeProcessingForUser(user.id);
  const due = countDueReviews(db, user.id);

  return (
    <AppShell
      user={toUserPublic(user)}
      initialDue={due}
      dailyLimit={getDailyDocLimit()}
      maxFileMb={getMaxFileMb()}
    >
      {children}
    </AppShell>
  );
}
