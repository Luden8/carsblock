import { useState, useTransition, type FormEvent } from "react";
import type { SaveState } from "./state";

/** Не <form action>: React очистил бы поля и при ошибке. */
export function useSave(action: (data: FormData) => Promise<SaveState>, onSaved?: (form: HTMLFormElement) => void) {
  const [state, setState] = useState<SaveState>({});
  const [pending, startTransition] = useTransition();
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    startTransition(async () => {
      const result = await action(data);
      setState(result);
      if (result.saved) onSaved?.(form);
    });
  };
  return { state, pending, submit, reset: () => setState({}) };
}
