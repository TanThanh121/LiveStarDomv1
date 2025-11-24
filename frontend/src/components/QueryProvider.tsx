"use client";

import { QueryClientProvider as Provider } from "@tanstack/react-query";
import queryClient from "@/lib/queryClient";
import { ReactNode } from "react";

export default function QueryProvider({ children }: { children: ReactNode }) {
  return <Provider client={queryClient}>{children}</Provider>;
}
