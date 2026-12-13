"use client";

import clsx from "clsx";
import { useUiSound } from "@/hooks/useUiSound";

export default function Button({ children, className, onClick, ...otherProps }: any) {
  const { click } = useUiSound();

  return (
    <button
      type="button"
      className={clsx("ss-btn", className)}
      onClick={(event) => {
        click();
        onClick?.(event);
      }}
      {...otherProps}
    >
      <span>{children}</span>
    </button>
  );
}
