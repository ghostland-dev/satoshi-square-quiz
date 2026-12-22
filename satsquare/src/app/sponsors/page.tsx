"use client";

import CrudPage from "@/components/admin/CrudPage";
import { YesNo } from "@/components/admin/DataTable";
import { Sponsor } from "@/types/main-types/main";

export default function SponsorsPage() {
  return (
    <CrudPage<Sponsor>
      title="Sponsors"
      item="sponsor"
      endpoint="/api/sponsors"
      nameOf={(sponsor) => sponsor.nom}
      deleteNote="Its donations and the users linked to it are deleted too."
      columns={[
        { label: "Name", render: (sponsor) => sponsor.nom },
        { label: "Address", render: (sponsor) => sponsor.adresseEclairage },
        { label: "Valid", render: (sponsor) => <YesNo value={sponsor.valide} /> },
        { label: "Confirmed", render: (sponsor) => <YesNo value={sponsor.estConfirme} /> },
      ]}
      fields={() => [
        { name: "nom", label: "Name" },
        { name: "adresseEclairage", label: "Address" },
        { name: "valide", label: "Valid", type: "checkbox", half: true },
        { name: "estConfirme", label: "Confirmed", type: "checkbox", half: true },
      ]}
      toForm={(sponsor) => ({
        nom: sponsor?.nom ?? "",
        adresseEclairage: sponsor?.adresseEclairage ?? "",
        valide: sponsor?.valide === 1,
        estConfirme: sponsor?.estConfirme ?? false,
      })}
      toPayload={(values) => ({ ...values, valide: values.valide ? 1 : 0 })}
    />
  );
}
