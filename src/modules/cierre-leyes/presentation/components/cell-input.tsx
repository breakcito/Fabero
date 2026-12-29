import React, { useEffect, useRef, useState } from "react";
import { Loader, Tooltip } from "@mantine/core";
import { IconCheck, IconHistory, IconTrash } from "@tabler/icons-react";
import { useNotify } from "../../../../hooks/useNotify";
import type { RES_CambiosLog } from "../../../../service/responses/_generic/cambios-log";

const DEBOUNCE_MS = 1000;
const SAVED_ICON_MS = 1600;

interface CellInputProps {
  initialValue: number;
  initialChecked: boolean;
  onSave: (val: number, checked: boolean) => Promise<boolean> | boolean | void;
  onDelete?: () => void;
  disabled?: boolean;
  saving?: boolean;
  logCambios?: RES_CambiosLog[] | null;
  onViewLog?: () => void;
  /** Oculta el botón de confirmar. Usado en la tabla de muestras externas y columnas de humedad/recuperación. */
  hideCheckbox?: boolean;
  /** Límites opcionales de validación numérica antes de guardar (p. ej. 0–100 para porcentajes). */
  min?: number;
  max?: number;
}

export const CellInput = ({
  initialValue,
  initialChecked,
  onSave,
  onDelete,
  disabled,
  saving,
  logCambios,
  onViewLog,
  hideCheckbox,
  min,
  max,
}: CellInputProps) => {
  const { notifyWarning } = useNotify();

  const [prevInitialValue, setPrevInitialValue] = useState(initialValue);
  const [val, setVal] = useState<string>(
    initialValue > 0 ? initialValue.toString() : "",
  );

  const [prevInitialChecked, setPrevInitialChecked] = useState(initialChecked);
  const [checked, setChecked] = useState(initialChecked);

  const [isFocused, setIsFocused] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved">(
    "idle",
  );

  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveSeqRef = useRef(0);
  const lastCommittedRef = useRef<number>(initialValue);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    };
  }, []);

  if (initialValue !== prevInitialValue) {
    setPrevInitialValue(initialValue);
    if (!isFocused) {
      setVal(initialValue > 0 ? initialValue.toString() : "");
    }
  }

  if (initialChecked !== prevInitialChecked) {
    setPrevInitialChecked(initialChecked);
    setChecked(initialChecked);
  }

  const hasLog = Boolean(logCambios && logCambios.length > 0);

  const executeSave = async (numericVal: number, nextChecked: boolean) => {
    lastCommittedRef.current = numericVal;
    const seq = ++saveSeqRef.current;

    if (savedTimerRef.current) {
      clearTimeout(savedTimerRef.current);
      savedTimerRef.current = null;
    }

    setSaveStatus("saving");
    const res = await onSave(numericVal, nextChecked);

    if (seq !== saveSeqRef.current) return;

    if (res !== false) {
      setSaveStatus("saved");
      savedTimerRef.current = setTimeout(() => {
        setSaveStatus("idle");
        savedTimerRef.current = null;
      }, SAVED_ICON_MS);
    } else {
      setSaveStatus("idle");
    }
  };

  const handleFocus = () => {
    setIsFocused(true);
    lastCommittedRef.current = initialValue;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextVal = e.target.value;
    setVal(nextVal);

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }

    const numericVal = parseFloat(nextVal);
    if (isNaN(numericVal)) return;
    if (min !== undefined && numericVal < min) return;
    if (max !== undefined && numericVal > max) return;
    if (numericVal === lastCommittedRef.current) return;

    const checkedSnapshot = checked;
    debounceTimerRef.current = setTimeout(() => {
      debounceTimerRef.current = null;
      const newChecked = hideCheckbox
        ? false
        : numericVal <= 0
          ? false
          : checkedSnapshot;
      if (!hideCheckbox && numericVal <= 0 && checkedSnapshot) {
        setChecked(false);
      }
      void executeSave(numericVal, newChecked);
    }, DEBOUNCE_MS);
  };

  const handleBlur = () => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    setIsFocused(false);

    const numericVal = parseFloat(val);
    if (!isNaN(numericVal)) {
      if (min !== undefined && numericVal < min) {
        notifyWarning(`El valor no puede ser menor a ${min}.`);
        setVal(initialValue > 0 ? initialValue.toString() : "");
        return;
      }
      if (max !== undefined && numericVal > max) {
        notifyWarning(`El valor no puede ser mayor a ${max}.`);
        setVal(initialValue > 0 ? initialValue.toString() : "");
        return;
      }
      if (numericVal !== lastCommittedRef.current) {
        const newChecked = hideCheckbox ? false : checked;
        if (!hideCheckbox && numericVal <= 0 && checked) {
          setChecked(false);
          notifyWarning(
            "El análisis se desmarcó como confirmado porque el valor no es mayor a cero.",
          );
        }
        void executeSave(
          numericVal,
          hideCheckbox ? false : numericVal <= 0 ? false : newChecked,
        );
      }
    } else if (val === "") {
      if (lastCommittedRef.current !== 0) {
        if (!hideCheckbox && checked) {
          setChecked(false);
          notifyWarning(
            "El análisis se desmarcó como confirmado porque el valor está vacío.",
          );
        }
        void executeSave(0, false);
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.currentTarget.blur();
    }
  };

  const handleCheckboxToggle = () => {
    if (disabled || hideCheckbox) return;
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    const numericVal = parseFloat(val) || 0;
    if (!checked && numericVal <= 0) {
      notifyWarning(
        "No se puede confirmar un análisis sin un valor mayor a cero.",
      );
      return;
    }
    const newChecked = !checked;
    setChecked(newChecked);
    void executeSave(numericVal, newChecked);
  };

  const mostrarLoader = saveStatus === "saving" || Boolean(saving);

  return (
    <div
      className={`flex items-center gap-0.5 ${
        hideCheckbox ? "min-w-18" : "min-w-22"
      } justify-center py-0.5`}
    >
      {!hideCheckbox && (
        <button
          type="button"
          disabled={disabled}
          onClick={handleCheckboxToggle}
          className={`w-4 h-4 rounded-md border flex items-center justify-center transition-all shrink-0 ${
            checked
              ? "bg-emerald-600 border-emerald-500 text-white shadow-sm shadow-emerald-900/30"
              : "border-zinc-700 bg-zinc-900/50 text-transparent hover:border-zinc-500"
          }`}
        >
          <IconCheck size={9} stroke={3} />
        </button>
      )}
      <input
        type="number"
        step="any"
        min={min}
        max={max}
        disabled={disabled}
        value={val}
        onFocus={handleFocus}
        onChange={handleChange}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        placeholder="0.00"
        className="w-14 h-6 text-center text-xs leading-none px-1 bg-zinc-950 border border-zinc-800 text-white rounded-md focus:border-zinc-400 focus:outline-none transition-all placeholder:text-zinc-700 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none disabled:opacity-50 disabled:cursor-not-allowed"
      />
      <span className="w-4 h-4 shrink-0 flex items-center justify-center ml-0.5">
        {mostrarLoader ? (
          <Loader size={16} color="indigo" />
        ) : saveStatus === "saved" ? (
          <IconCheck
            size={16}
            stroke={2.8}
            className="text-emerald-400 animate-saved-check"
          />
        ) : null}
      </span>
      {hasLog && (
        <Tooltip label="Ver historial de cambios" withArrow position="top">
          <button
            type="button"
            onClick={onViewLog}
            className="p-0.5 text-amber-400 hover:text-amber-300 rounded-md hover:bg-amber-500/10 transition-all flex items-center justify-center"
          >
            <IconHistory size={11} />
          </button>
        </Tooltip>
      )}
      {onDelete && !disabled && (
        <button
          type="button"
          onClick={onDelete}
          className="p-0.5 text-zinc-500 hover:text-red-400 rounded-md hover:bg-zinc-850 transition-all"
        >
          <IconTrash size={11} />
        </button>
      )}
    </div>
  );
};
