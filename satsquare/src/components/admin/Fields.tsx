"use client";

import { useState } from "react";

export type FormValues = Record<string, any>;

export interface Field {
  name: string;
  label: string;
  type?: "text" | "email" | "password" | "number" | "datetime-local" | "textarea" | "checkbox" | "select" | "image";
  optional?: boolean;
  hint?: string;
  options?: { value: string | number; label: string }[];
  /** Shown on the same line as the next field with this flag. */
  half?: boolean;
}

interface Props {
  fields: Field[];
  values: FormValues;
  onChange: (values: FormValues) => void;
}

/** Reads an image as a data URL, the format saved in the database. */
export function readImage(file: File | undefined, onRead: (url: string) => void, onProblem: (message: string) => void) {
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    onProblem("Choose an image file.");
    return;
  }
  const reader = new FileReader();
  reader.onload = () => onRead(String(reader.result));
  reader.onerror = () => onProblem("The image could not be read.");
  reader.readAsDataURL(file);
}

function Input({ field, value, set }: { field: Field; value: any; set: (value: any) => void }) {
  const { name, label, type = "text", optional, hint, options } = field;
  const [problem, setProblem] = useState("");

  if (type === "checkbox") {
    return (
      <label className="ss-check">
        <input type="checkbox" checked={Boolean(value)} onChange={(event) => set(event.target.checked)} />
        {label}
      </label>
    );
  }

  const shared = {
    name,
    className: "ss-input",
    required: !optional,
    value: value ?? "",
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      set(event.target.value),
  };

  return (
    <div className="ss-field">
      <label className="ss-field">
        {label}
        {type === "textarea" ? (
          <textarea rows={3} {...shared} />
        ) : type === "select" ? (
          <select {...shared}>
            <option value="">Choose</option>
            {options?.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        ) : (
          <input
            type={type === "image" ? "text" : type}
            min={type === "number" ? 0 : undefined}
            autoComplete={type === "password" ? "new-password" : "off"}
            {...shared}
          />
        )}
      </label>
      {type === "image" && (
        <>
          <input
            type="file"
            accept="image/*"
            aria-label={`${label}, from a file`}
            onChange={(event) => {
              setProblem("");
              readImage(event.target.files?.[0], set, setProblem);
            }}
          />
          {problem && <p className="ss-error">{problem}</p>}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {value && <img className="ss-preview" src={value} alt="Preview" />}
        </>
      )}
      {hint && <p className="ss-hint">{hint}</p>}
    </div>
  );
}

export default function Fields({ fields, values, onChange }: Props) {
  const input = (field: Field) => (
    <Input
      key={field.name}
      field={field}
      value={values[field.name]}
      set={(value) => onChange({ ...values, [field.name]: value })}
    />
  );
  const rows: React.ReactNode[] = [];
  for (let index = 0; index < fields.length; index += 1) {
    const field = fields[index];
    const next = fields[index + 1];
    if (field.half && next?.half) {
      rows.push(
        <div key={field.name} className="is-pair">
          {input(field)}
          {input(next)}
        </div>
      );
      index += 1;
    } else rows.push(input(field));
  }
  return <>{rows}</>;
}
