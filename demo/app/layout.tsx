import type { Metadata } from "next";
import type { ReactNode } from "react";

import "./demo.css";

export const metadata: Metadata = {
  title: "HR ERP · The leave-balance release review",
  description:
    "Make a release recommendation about an employee’s dated PTO statement, then follow the request and evidence through HR.",
};

export default function DemoLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
