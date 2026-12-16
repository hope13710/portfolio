import type { Metadata } from "next";

import { AdminApp } from "@/components/admin/AdminApp";

export const metadata: Metadata = {
  title: "Writings 관리",
  robots: { index: false, follow: false },
};

/** Private writing admin. The page itself is public, but does nothing without a GitHub token for this repository. */
export default function AdminPage() {
  return (
    <main id="main" tabIndex={-1} className="admin-page">
      <AdminApp />
    </main>
  );
}
