"use client";

import CrudPage from "@/components/admin/CrudPage";
import { YesNo, date } from "@/components/admin/DataTable";
import { useList } from "@/hooks/useList";
import { Role, Utilisateur } from "@/types/main-types/main";

export default function UsersPage() {
  const { rows: roles } = useList<Role>("/api/roles");

  return (
    <CrudPage<Utilisateur>
      title="Users"
      item="user"
      endpoint="/api/utilisateurs"
      nameOf={(user) => user.pseudo || user.email}
      deleteNote="The quizzes and events of this user are deleted too."
      columns={[
        { label: "Name", render: (user) => user.pseudo },
        { label: "Email", render: (user) => user.email },
        { label: "Role", render: (user) => user.role?.nom },
        { label: "Sponsor", render: (user) => <YesNo value={user.sponsorId} /> },
        { label: "Association", render: (user) => <YesNo value={user.associationId} /> },
        { label: "Created", render: (user) => date(user.creeLe) },
      ]}
      fields={(editing) => [
        { name: "pseudo", label: "Name" },
        { name: "email", label: "Email", type: "email" },
        {
          name: "mot_de_passe",
          label: "Password",
          type: "password",
          optional: editing,
          hint: editing ? "Leave empty to keep the current password." : undefined,
        },
        {
          name: "roleId",
          label: "Role",
          type: "select",
          options: (roles ?? []).map((role) => ({ value: role.id, label: role.nom })),
        },
      ]}
      toForm={(user) => ({
        pseudo: user?.pseudo ?? "",
        email: user?.email ?? "",
        mot_de_passe: "",
        roleId: user?.roleId ?? "",
      })}
      toPayload={(values) => ({ ...values, roleId: Number(values.roleId), statut_compte: true })}
    />
  );
}
