"use client";

import CrudPage from "@/components/admin/CrudPage";
import { Role } from "@/types/main-types/main";

export default function RolesPage() {
  return (
    <CrudPage<Role>
      title="Roles"
      item="role"
      endpoint="/api/roles"
      nameOf={(role) => role.nom}
      deleteNote="The users who have this role are deleted with it."
      columns={[{ label: "Name", render: (role) => role.nom }]}
      fields={() => [{ name: "nom", label: "Name" }]}
      toForm={(role) => ({ nom: role?.nom ?? "" })}
    />
  );
}
