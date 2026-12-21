"use client";

import clsx from "clsx";
import { audio } from "@/lib/audio";

interface Props extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  ghost?: boolean;
}

export default function Button({ children, className, ghost, onClick, type = "button", ...rest }: Props) {
  return (
    <button
      type={type}
      className={clsx("ss-btn", ghost && "ss-btn-ghost", className)}
      onClick={(event) => {
        audio.play("click");
        onClick?.(event);
      }}
      {...rest}
    >
      {children}
    </button>
  );
}
