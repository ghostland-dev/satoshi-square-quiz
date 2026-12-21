"use client";

import { signOut, useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import Button from "@/components/Button";
import { UserDTO } from "@/types/userDto";
import LinkedWallet from "./LinkedWallet";

async function send(url: string, method: string, body: unknown) {
  const response = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || data.error || "The request failed.");
  return data;
}

export default function ProfileDetail() {
  const { data: session } = useSession();
  const router = useRouter();
  const email = session?.user?.email;
  const [user, setUser] = useState<UserDTO | null>(null);
  const [passwords, setPasswords] = useState({ old: "", next: "", confirm: "" });
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!email) return;
    fetch(`/api/users?email=${encodeURIComponent(email)}`)
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then(setUser)
      .catch(() => toast.error("Your profile could not be loaded."));
  }, [email]);

  const changePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    if (passwords.next !== passwords.confirm) {
      toast.error("The new passwords do not match.");
      return;
    }
    try {
      await send("/api/users/reset-password", "POST", {
        email,
        oldPassword: passwords.old,
        newPassword: passwords.next,
      });
      setPasswords({ old: "", next: "", confirm: "" });
      toast.success("Password changed.");
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const deleteAccount = async () => {
    try {
      await send("/api/users/delete-account", "DELETE", { email });
      await signOut({ redirect: false });
      router.push("/");
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  if (!user) return <p className="p-10">Loading...</p>;

  const fields = [
    { key: "old", label: "Current password", autoComplete: "current-password" },
    { key: "next", label: "New password", autoComplete: "new-password" },
    { key: "confirm", label: "Repeat the new password", autoComplete: "new-password" },
  ] as const;

  return (
    <div className="grid w-full items-start gap-6 rounded-lg bg-[#EBEBF8] p-6 md:grid-cols-3">
      <section className="ss-panel">
        <h2 className="ss-card-title">Account</h2>
        <dl className="grid gap-3 text-slate-800">
          {[
            ["Name", user.pseudo],
            ["Email", user.email],
            ["Role", user.role || "None"],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm text-slate-500">{label}</dt>
              <dd className="break-words font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
        {confirmDelete ? (
          <>
            <p className="ss-error">This deletes your account for good.</p>
            <Button onClick={deleteAccount}>Delete my account</Button>
            <Button ghost onClick={() => setConfirmDelete(false)}>
              Keep it
            </Button>
          </>
        ) : (
          <Button ghost onClick={() => setConfirmDelete(true)}>
            Delete the account
          </Button>
        )}
      </section>

      <LinkedWallet />

      <form className="ss-panel" onSubmit={changePassword}>
        <h2 className="ss-card-title">Password</h2>
        {fields.map(({ key, label, autoComplete }) => (
          <label key={key} className="ss-field">
            {label}
            <input
              type="password"
              required
              className="ss-input"
              autoComplete={autoComplete}
              value={passwords[key]}
              onChange={(event) => setPasswords({ ...passwords, [key]: event.target.value })}
            />
          </label>
        ))}
        <Button type="submit">Change the password</Button>
      </form>
    </div>
  );
}
