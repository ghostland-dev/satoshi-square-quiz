"use client";

import CrudPage from "@/components/admin/CrudPage";
import { YesNo, dateTime } from "@/components/admin/DataTable";
import { Evenement } from "@/types/main-types/main";

/** Local time in the format of a datetime-local field. */
function toInput(value: Date | string | undefined) {
  if (!value) return "";
  const time = new Date(value);
  return new Date(time.getTime() - time.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

export default function EventsPage() {
  return (
    <CrudPage<Evenement>
      title="Events"
      item="event"
      endpoint="/api/events"
      nameOf={(event) => event.nom}
      deleteNote="Its donations and results are deleted too."
      columns={[
        { label: "Name", render: (event) => event.nom },
        { label: "Description", render: (event) => event.description },
        { label: "Starts", render: (event) => dateTime(event.commenceA) },
        { label: "Ends", render: (event) => dateTime(event.termineA) },
        { label: "Public", render: (event) => <YesNo value={event.estPublic} /> },
      ]}
      fields={() => [
        { name: "nom", label: "Name" },
        { name: "description", label: "Description", type: "textarea" },
        { name: "commenceA", label: "Starts", type: "datetime-local", half: true },
        { name: "termineA", label: "Ends", type: "datetime-local", half: true },
        { name: "satMinimum", label: "Entry, in sats", type: "number", half: true },
        { name: "recompenseJoueurs", label: "Players' share, in percent", type: "number", half: true },
        { name: "donAssociation", label: "Association's share, in percent", type: "number", half: true },
        { name: "donPlateforme", label: "Platform's share, in percent", type: "number", half: true },
        { name: "estPublic", label: "Public", type: "checkbox", half: true },
        { name: "estGratuit", label: "Free entry", type: "checkbox", half: true },
      ]}
      toForm={(event) => ({
        nom: event?.nom ?? "",
        description: event?.description ?? "",
        commenceA: toInput(event?.commenceA),
        termineA: toInput(event?.termineA),
        satMinimum: event?.satMinimum ?? 0,
        recompenseJoueurs: event?.recompenseJoueurs ?? 0,
        donAssociation: event?.donAssociation ?? 0,
        donPlateforme: event?.donPlateforme ?? 0,
        estPublic: event?.estPublic ?? false,
        estGratuit: event?.estGratuit ?? false,
      })}
      toPayload={(values) => {
        const commenceA = new Date(values.commenceA);
        const termineA = new Date(values.termineA);
        if (termineA <= commenceA) throw new Error("The event must end after it starts.");
        return {
          ...values,
          commenceA,
          termineA,
          satMinimum: Number(values.satMinimum),
          recompenseJoueurs: Number(values.recompenseJoueurs),
          donAssociation: Number(values.donAssociation),
          donPlateforme: Number(values.donPlateforme),
        };
      }}
    />
  );
}
