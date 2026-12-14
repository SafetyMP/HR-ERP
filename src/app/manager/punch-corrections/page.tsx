import type { Metadata } from "next";

import { redirectDevJwtToSession } from "@/lib/auth/redirect-dev-jwt";

import { ManagerPunchCorrectionsClient } from "./manager-punch-corrections-client";

export const metadata: Metadata = {
  title: "Punch corrections",
  description: "Escalate punch adjustments for HR / Payroll review",
};

type Props = {
  searchParams?: Promise<{ devJwt?: string }>;
};

export default async function ManagerPunchCorrectionsPage(props: Props) {
  const sp = props.searchParams ? await props.searchParams : {};
  redirectDevJwtToSession(sp.devJwt, "/manager/punch-corrections");

  return (
    <div className="mx-auto flex min-h-[60vh] w-full max-w-3xl flex-col gap-8 px-6 py-12">
      <header>
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-muted-foreground">People leadership</p>
        <h1 className="mt-2 text-3xl font-semibold text-zinc-950 dark:text-white">Punch correction proposals</h1>
        <p className="mt-2 max-w-prose text-sm text-zinc-600 dark:text-zinc-400">
          Submit structured corrections for payroll operations — authoritative punches remain unchanged until HR approves downstream.
        </p>
      </header>
      <ManagerPunchCorrectionsClient />
    </div>
  );
}
