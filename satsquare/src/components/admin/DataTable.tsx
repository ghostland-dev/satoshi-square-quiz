"use client";

import { forwardRef, useMemo, useState } from "react";
import { FaCheck, FaSearch, FaTimes } from "react-icons/fa";
import Button from "@/components/Button";
import Loader from "@/components/Loader";

export interface Column<T> {
  label: string;
  render: (row: T, index: number) => React.ReactNode;
  number?: boolean;
}

interface Props<T> {
  /** What the table lists, in the plural: "sponsors". */
  name: string;
  rows: T[] | null;
  failed: boolean;
  onRetry: () => void;
  columns: Column<T>[];
  /** Text matched by the search field. */
  search: (row: T) => string;
  actions?: (row: T) => React.ReactNode;
}

export function YesNo({ value }: { value: unknown }) {
  return value ? (
    <span className="yes-no is-yes">
      <FaCheck aria-hidden /> Yes
    </span>
  ) : (
    <span className="yes-no">
      <FaTimes aria-hidden /> No
    </span>
  );
}

export const date = (value: string | Date | null | undefined) =>
  value ? new Date(value).toLocaleDateString("en", { dateStyle: "medium" }) : "";

export const dateTime = (value: string | Date) =>
  new Date(value).toLocaleString("en", { dateStyle: "medium", timeStyle: "short" });

function Table<T>(
  { name, rows, failed, onRetry, columns, search, actions }: Props<T>,
  ref: React.ForwardedRef<HTMLTableElement>
) {
  const [query, setQuery] = useState("");
  // The index is kept, so a rank does not change while searching.
  const found = useMemo(() => {
    const text = query.trim().toLowerCase();
    return (rows ?? []).map((row, index) => ({ row, index })).filter(({ row }) => search(row).toLowerCase().includes(text));
  }, [rows, query, search]);

  if (!rows && !failed) return <Loader />;

  return (
    <section className="admin-table">
      {rows && rows.length > 0 && (
        <label className="admin-search">
          <FaSearch aria-hidden />
          <input
            type="search"
            className="ss-input"
            aria-label={`Search ${name}`}
            placeholder={`Search ${name}`}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
      )}
      {found.length > 0 && (
        <div className="admin-scroll">
          <table ref={ref}>
            <thead>
              <tr>
                {columns.map(({ label, number }) => (
                  <th key={label} scope="col" className={number ? "is-number" : undefined}>
                    {label}
                  </th>
                ))}
                {actions && (
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {found.map(({ row, index }) => (
                <tr key={index}>
                  {columns.map(({ label, render, number }) => (
                    <td key={label} className={number ? "is-number" : undefined}>
                      {render(row, index)}
                    </td>
                  ))}
                  {actions && (
                    <td>
                      <div className="admin-actions">{actions(row)}</div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {failed && (
        <div className="admin-empty">
          <p className="ss-error mb-4">The {name} could not be loaded.</p>
          <Button className="is-fit" onClick={onRetry}>
            Try again
          </Button>
        </div>
      )}
      {!failed && found.length === 0 && (
        <p className="admin-empty">{rows?.length ? `No ${name} match your search.` : `No ${name} yet.`}</p>
      )}
    </section>
  );
}

export default forwardRef(Table) as <T>(
  props: Props<T> & { ref?: React.Ref<HTMLTableElement> }
) => React.ReactElement;
