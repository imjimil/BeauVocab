"use client";

import { HydrationProvider } from "@/components/HydrationProvider";
import { BottomNav } from "@/components/BottomNav";

export function ClientShell({ children }: { children: React.ReactNode }) {
  return (
    <HydrationProvider>
      <main className="flex-1 w-full max-w-lg mx-auto pb-20">
        {children}
      </main>
      <BottomNav />
    </HydrationProvider>
  );
}
