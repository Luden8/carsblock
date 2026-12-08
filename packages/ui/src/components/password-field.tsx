"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { TextField, type TextFieldProps } from "./field";

type Props = Omit<TextFieldProps, "type" | "trailing"> & { showLabel: string; hideLabel: string };

export function PasswordField({ showLabel, hideLabel, ...props }: Props) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return (
    <TextField
      {...props}
      type={visible ? "text" : "password"}
      trailing={
        <button
          type="button"
          aria-label={visible ? hideLabel : showLabel}
          aria-pressed={visible}
          onClick={() => setVisible(!visible)}
          className="flex size-11 items-center justify-center rounded-control text-muted hover:text-text"
        >
          <Icon aria-hidden className="size-5" />
        </button>
      }
    />
  );
}
