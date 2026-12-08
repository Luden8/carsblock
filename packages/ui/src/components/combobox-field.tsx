"use client";

import { useCombobox } from "downshift";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { cn } from "../lib/cn";
import { a11yProps, controlStyles, FieldShell, type FieldProps } from "./field-shell";

export type ComboboxOption = { id: string; label: string; description?: string };

type Props = FieldProps & {
  /** Имя текстового поля в форме. */
  name: string;
  /** Имя скрытого поля с id выбранного варианта. */
  idName: string;
  defaultValue?: string;
  defaultId?: string;
  loadOptions: (query: string, signal: AbortSignal) => Promise<ComboboxOption[]>;
  /** Объявления для скринридера на языке приложения. */
  statusText: { count: (count: number) => string; empty: string };
  className?: string;
};

const DEBOUNCE_MS = 200;
const MIN_QUERY = 2;

/** Поле с подсказками. Свой текст тоже принимается: тогда id остаётся пустым. */
export function ComboboxField({
  label,
  error,
  hint,
  name,
  idName,
  defaultValue = "",
  defaultId = "",
  loadOptions,
  statusText,
  className,
}: Props) {
  const [text, setText] = useState(defaultValue);
  const [selectedId, setSelectedId] = useState(defaultId);
  const [found, setFound] = useState<{ query: string; options: ComboboxOption[] }>({ query: "", options: [] });
  const query = text.trim();
  // Загрузчик может создаваться заново на каждом рендере, это не повод повторять запрос.
  const loader = useRef(loadOptions);
  useEffect(() => {
    loader.current = loadOptions;
  });

  useEffect(() => {
    if (query.length < MIN_QUERY || selectedId) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      loader
        .current(query, controller.signal)
        .then((options) => setFound({ query, options }))
        // Подсказки необязательны: при сбое остаётся обычное текстовое поле.
        .catch(() => {});
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, selectedId]);

  const options = query.length >= MIN_QUERY && !selectedId ? found.options : [];
  const nothingFound = !selectedId && found.query === query && query.length >= MIN_QUERY && found.options.length === 0;

  const { isOpen, highlightedIndex, getLabelProps, getInputProps, getMenuProps, getItemProps } = useCombobox({
    items: options,
    inputValue: text,
    selectedItem: null,
    itemToString: (item) => item?.label ?? "",
    onSelectedItemChange: ({ selectedItem }) => {
      if (!selectedItem) return;
      setText(selectedItem.label);
      setSelectedId(selectedItem.id);
    },
  });

  // Набрали название целиком и ушли из поля: берём id, только если совпадение одно.
  function adoptExactMatch() {
    const same = options.filter((option) => option.label.toLowerCase() === query.toLowerCase());
    if (same.length === 1) setSelectedId(same[0]!.id);
  }

  const showList = isOpen && options.length > 0;
  // Текст обновляется прямо в onChange: колбэки Downshift приходят позже рендера и теряют буквы.
  const inputProps = getInputProps({
    onBlur: adoptExactMatch,
    onChange: (event: ChangeEvent<HTMLInputElement>) => {
      setText(event.target.value);
      setSelectedId("");
    },
  });
  const { id } = inputProps;

  return (
    <FieldShell
      id={id}
      label={label}
      labelProps={getLabelProps()}
      error={error}
      hint={hint}
      className={className}
    >
      <div className="relative">
        <input {...inputProps} {...a11yProps(id, error, hint)} name={name} autoComplete="off" className={controlStyles} />
        <input type="hidden" name={idName} value={selectedId} />
        <ul
          {...getMenuProps()}
          className={cn(
            "absolute inset-x-0 top-full z-20 mt-1 max-h-64 overflow-y-auto rounded-control border border-border-strong bg-surface py-1 shadow-lg",
            !showList && "hidden",
          )}
        >
          {showList
            ? options.map((option, index) => (
                <li
                  key={option.id}
                  {...getItemProps({ item: option, index })}
                  className={cn(
                    "flex min-h-11 cursor-pointer items-center justify-between gap-3 px-3 py-1.5 text-sm",
                    highlightedIndex === index && "bg-surface-2",
                  )}
                >
                  <span className="font-medium">{option.label}</span>
                  {option.description ? <span className="text-end text-muted">{option.description}</span> : null}
                </li>
              ))
            : null}
        </ul>
      </div>
      <p role="status" className="sr-only">
        {showList ? statusText.count(options.length) : nothingFound ? statusText.empty : ""}
      </p>
    </FieldShell>
  );
}
