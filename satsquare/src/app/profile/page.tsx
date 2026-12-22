"use client";

import AdminShell from "@/components/admin/AdminShell";
import ProfileDetail from "@/components/ProfileDetail/ProfileDetail";

export default function ProfilePage() {
  return (
    <AdminShell title="Profile">
      <ProfileDetail />
    </AdminShell>
  );
}
