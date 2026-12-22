"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { FaPen, FaPlus, FaTrash } from "react-icons/fa";
import Button from "@/components/Button";
import { useList } from "@/hooks/useList";
import AdminShell from "./AdminShell";
import DataTable, { type Column } from "./DataTable";
import Fields, { type Field, type FormValues } from "./Fields";
import Modal from "./Modal";

interface Props<T> {
  title: string;
  /** One item, in lower case: "sponsor". */
  item: string;
  /** List address. Items are read, changed and deleted at `${endpoint}/id`. */
  endpoint: string;
  /** Address used to change and delete, when it is not the list address. */
  itemEndpoint?: string;
  columns: Column<T>[];
  nameOf: (row: T) => string;
  /** Extra sentence shown before a deletion. */
  deleteNote?: string;
  /** Page that creates (`/create`) and edits (`/id`) an item, instead of the form. */
  editor?: string;
  fields?: (editing: boolean) => Field[];
  toForm?: (row: T | null) => FormValues;
  toPayload?: (values: FormValues) => unknown;
}

async function request(url: string, method: string, body?: unknown) {
  const response = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error || "The request failed.");
  }
}

/** List of the administration, with its search, form and deletion. */
export default function CrudPage<T extends { id: number }>({
  title,
  item,
  endpoint,
  itemEndpoint = endpoint,
  columns,
  nameOf,
  deleteNote,
  editor,
  fields,
  toForm,
  toPayload,
}: Props<T>) {
  const { rows, failed, reload } = useList<T>(endpoint);
  const [form, setForm] = useState<{ row: T | null; values: FormValues } | null>(null);
  const [removed, setRemoved] = useState<T | null>(null);

  const open = (row: T | null) => setForm({ row, values: toForm?.(row) ?? {} });

  // The dashboard links here with ?new to open the form at once.
  useEffect(() => {
    if (!editor && new URLSearchParams(window.location.search).has("new")) open(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const add = (
    <>
      <FaPlus aria-hidden /> Add {/^[aeiou]/.test(item) && item !== "user" ? "an" : "a"} {item}
    </>
  );

  return (
    <AdminShell
      title={title}
      actions={
        editor ? (
          <Link className="ss-btn" href={`${editor}/create`}>
            {add}
          </Link>
        ) : (
          <Button onClick={() => open(null)}>{add}</Button>
        )
      }
    >
      <DataTable
        name={title.toLowerCase()}
        rows={rows}
        failed={failed}
        onRetry={reload}
        columns={columns}
        search={nameOf}
        actions={(row) => (
          <>
            {editor ? (
              <Link className="ss-icon-btn on-light" href={`${editor}/${row.id}`} aria-label={`Edit ${nameOf(row)}`}>
                <FaPen aria-hidden />
              </Link>
            ) : (
              <button type="button" className="ss-icon-btn on-light" aria-label={`Edit ${nameOf(row)}`} onClick={() => open(row)}>
                <FaPen aria-hidden />
              </button>
            )}
            <button
              type="button"
              className="ss-icon-btn on-light is-danger"
              aria-label={`Delete ${nameOf(row)}`}
              onClick={() => setRemoved(row)}
            >
              <FaTrash aria-hidden />
            </button>
          </>
        )}
      />

      {form && fields && (
        <Modal
          title={form.row ? `Edit ${nameOf(form.row)}` : `New ${item}`}
          submitLabel="Save"
          onClose={() => setForm(null)}
          onSubmit={async () => {
            const payload = toPayload ? toPayload(form.values) : form.values;
            if (form.row) await request(`${itemEndpoint}/${form.row.id}`, "PUT", payload);
            else await request(itemEndpoint, "POST", payload);
            toast.success("Saved.");
            await reload();
          }}
        >
          <Fields
            fields={fields(Boolean(form.row))}
            values={form.values}
            onChange={(values) => setForm({ ...form, values })}
          />
        </Modal>
      )}

      {removed && (
        <Modal
          title={`Delete this ${item}?`}
          submitLabel="Delete"
          danger
          onClose={() => setRemoved(null)}
          onSubmit={async () => {
            await request(`${itemEndpoint}/${removed.id}`, "DELETE");
            toast.success("Deleted.");
            await reload();
          }}
        >
          <p>
            <strong>{nameOf(removed)}</strong> will be deleted for good. {deleteNote}
          </p>
        </Modal>
      )}
    </AdminShell>
  );
}
