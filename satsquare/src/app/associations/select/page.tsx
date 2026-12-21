"use client";

import { useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import Loader from "@/components/Loader";
import { useList } from "@/hooks/useList";
import { Association } from "@/types/main-types/main";

export default function SelectAssociationsPage() {
  const { rows, failed } = useList<Association>("/api/associations");
  const [query, setQuery] = useState("");
  const found = rows?.filter(({ nom }) => nom.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <AdminShell title="Choose associations">
      {!rows && !failed && <Loader />}
      {failed && <p>The associations could not be loaded.</p>}
      {found && (
        <section className="ss-panel">
          <input
            type="search"
            className="ss-input"
            aria-label="Search associations"
            placeholder="Search associations"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <ul className="grid gap-4 md:grid-cols-3">
            {found.map((association) => (
              <li key={association.id}>
                <label className="choice">
                  <input type="checkbox" value={association.id} />
                  <span>
                    <strong className="block">{association.nom}</strong>
                    <span className="ss-hint block">{association.adresseEclairage}</span>
                    <span className="ss-hint block">{association.estConfirme ? "Confirmed" : "Not confirmed"}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
          {found.length === 0 && <p className="ss-hint">No association found.</p>}
        </section>
      )}
    </AdminShell>
  );
}
