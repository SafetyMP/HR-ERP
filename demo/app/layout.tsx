import type { Metadata } from "next";
import type { ReactNode } from "react";

import "./demo.css";
import "./planner.css";

export const metadata: Metadata = {
  title: "HR ERP · Would you release this HR update?",
  description:
    "Review a coding agent’s portal change before Alex books a trip. Check the leave statement, compare a fix and trace which statement each build selected.",
};

export default function DemoLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
