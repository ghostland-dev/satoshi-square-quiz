"use client";

import CrudPage from "@/components/admin/CrudPage";
import { YesNo } from "@/components/admin/DataTable";
import { Association } from "@/types/main-types/main";

export default function AssociationsPage() {
  return (
    <CrudPage<Association>
      title="Associations"
      item="association"
      endpoint="/api/associations"
      nameOf={(association) => association.nom}
      deleteNote="Its donations and the users linked to it are deleted too."
      columns={[
        { label: "Name", render: (association) => association.nom },
        { label: "Address", render: (association) => association.adresseEclairage },
        { label: "Valid", render: (association) => <YesNo value={association.valide} /> },
        { label: "Confirmed", render: (association) => <YesNo value={association.estConfirme} /> },
      ]}
      fields={() => [
        { name: "nom", label: "Name" },
        { name: "adresseEclairage", label: "Address" },
        { name: "logoUrl", label: "Logo address", type: "image", optional: true },
        { name: "valide", label: "Valid", type: "checkbox", half: true },
        { name: "estConfirme", label: "Confirmed", type: "checkbox", half: true },
      ]}
      toForm={(association) => ({
        nom: association?.nom ?? "",
        adresseEclairage: association?.adresseEclairage ?? "",
        logoUrl: association?.logoUrl ?? "",
        valide: association?.valide === 1,
        estConfirme: association?.estConfirme ?? false,
      })}
      toPayload={(values) => ({ ...values, valide: values.valide ? 1 : 0 })}
    />
  );
}
