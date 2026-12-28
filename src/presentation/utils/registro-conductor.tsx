import { useEffect, useMemo, useState } from "react";
import { TextInput, Button, Alert, SimpleGrid } from "@mantine/core";
import { IconUser, IconExclamationCircle } from "@tabler/icons-react";
import { useRegistroConductor } from "../../hooks/useRegistroConductor";
import { AuxService } from "../../service/auxiliar.service";
import {
  getCoincidencias,
  normalizeText as normalizarComparacion,
} from "../../shared/functions/get-coincidencias";
import type { RES_Conductor } from "../../service/responses/conductor";
import {
  AlertaCoincidencias,
  type CoincidenciaItem,
} from "./alerta-coincidencias";
import { InputCoincidencias } from "./input-coincidencias";

interface Props {
  onCancel: () => void;
  onSuccess: (conductor: RES_Conductor) => void;
}

export const RegistroConductor = ({ onCancel, onSuccess }: Props) => {
  const { payload, handleChange, submit, loading, error } = useRegistroConductor(
    (conductor: RES_Conductor) => {
      onSuccess(conductor);
    },
  );
  const [conductoresExistentes, setConductoresExistentes] = useState<
    RES_Conductor[]
  >([]);

  useEffect(() => {
    let active = true;
    AuxService.get_conductores()
      .then((data) => {
        if (active) setConductoresExistentes(data ?? []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const mapConductor = (
    c: RES_Conductor,
    esExacto: boolean,
  ): CoincidenciaItem => {
    const detalle = [
      c.dni ? `DNI: ${c.dni}` : null,
      c.numero_licencia ? `Licencia: ${c.numero_licencia}` : null,
    ]
      .filter(Boolean)
      .join(" · ");
    return {
      key: c.id_conductor,
      label: c.nombre_completo,
      detalle: detalle || null,
      esExacto,
    };
  };

  const coincidenciasNombre = useMemo<CoincidenciaItem[]>(() => {
    const query = `${payload.nombre} ${payload.apellido}`.trim();
    if (query.length < 2 || conductoresExistentes.length === 0) return [];
    const norm = normalizarComparacion(query);
    return getCoincidencias(conductoresExistentes, query, {
      keys: ["nombre_completo"],
      fuseThreshold: 0.3,
    }).map((r) =>
      mapConductor(
        r.item,
        Boolean(norm) && normalizarComparacion(r.item.nombre_completo) === norm,
      ),
    );
  }, [conductoresExistentes, payload.nombre, payload.apellido]);

  const coincidenciasDni = useMemo<CoincidenciaItem[]>(() => {
    const query = payload.dni.trim();
    if (query.length < 2 || conductoresExistentes.length === 0) return [];
    const norm = normalizarComparacion(query);
    return getCoincidencias(conductoresExistentes, query, {
      keys: ["dni"],
      fuseThreshold: 0.15,
    }).map((r) =>
      mapConductor(
        r.item,
        Boolean(norm) && normalizarComparacion(r.item.dni) === norm,
      ),
    );
  }, [conductoresExistentes, payload.dni]);

  const coincidenciasLicencia = useMemo<CoincidenciaItem[]>(() => {
    const query = payload.numero_licencia.trim();
    if (query.length < 2 || conductoresExistentes.length === 0) return [];
    const norm = normalizarComparacion(query);
    return getCoincidencias(conductoresExistentes, query, {
      keys: ["numero_licencia"],
      fuseThreshold: 0.2,
    }).map((r) =>
      mapConductor(
        r.item,
        Boolean(norm) &&
          normalizarComparacion(r.item.numero_licencia) === norm,
      ),
    );
  }, [conductoresExistentes, payload.numero_licencia]);

  const coincidencias = useMemo<CoincidenciaItem[]>(() => {
    const map = new Map<string | number, CoincidenciaItem>();
    for (const item of [
      ...coincidenciasNombre,
      ...coincidenciasDni,
      ...coincidenciasLicencia,
    ]) {
      const prev = map.get(item.key);
      map.set(
        item.key,
        prev
          ? { ...item, esExacto: Boolean(prev.esExacto || item.esExacto) }
          : item,
      );
    }
    return Array.from(map.values());
  }, [coincidenciasNombre, coincidenciasDni, coincidenciasLicencia]);

  const fieldClasses = {
    input:
      "bg-zinc-900/50 border-zinc-800 focus:border-zinc-300 focus:ring-1 focus:ring-zinc-300 text-white placeholder:text-zinc-500 transition-all",
    label: "text-zinc-300 mb-1 font-medium",
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      {error && (
        <Alert
          icon={<IconExclamationCircle size={16} />}
          color="red"
          variant="filled"
          radius="lg"
        >
          {error}
        </Alert>
      )}

      <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
        <InputCoincidencias items={coincidenciasNombre} entidad="Conductores">
          <TextInput
            label="Nombres"
            placeholder="Ej. Juan"
            radius="lg"
            size="xs"
            required
            value={payload.nombre}
            onChange={(e) => handleChange("nombre", e.target.value)}
            classNames={fieldClasses}
          />
        </InputCoincidencias>
        <InputCoincidencias items={coincidenciasNombre} entidad="Conductores">
          <TextInput
            label="Apellidos"
            placeholder="Ej. Pérez"
            radius="lg"
            size="xs"
            required
            value={payload.apellido}
            onChange={(e) => handleChange("apellido", e.target.value)}
            classNames={fieldClasses}
          />
        </InputCoincidencias>
      </SimpleGrid>

      <InputCoincidencias items={coincidenciasDni} entidad="Conductores">
        <TextInput
          label="DNI"
          placeholder="Ej. 12345678"
          radius="lg"
          size="xs"
          required
          maxLength={8}
          value={payload.dni}
          onChange={(e) => {
            const cleanVal = e.target.value.replace(/\D/g, "").slice(0, 8);
            handleChange("dni", cleanVal);
          }}
          classNames={fieldClasses}
        />
      </InputCoincidencias>

      <InputCoincidencias items={coincidenciasLicencia} entidad="Conductores">
        <TextInput
          label="Nro. Licencia de Conducir"
          placeholder="Ej. Q12345678"
          radius="lg"
          size="xs"
          required
          value={payload.numero_licencia}
          onChange={(e) => handleChange("numero_licencia", e.target.value)}
          classNames={fieldClasses}
        />
      </InputCoincidencias>

      <AlertaCoincidencias items={coincidencias} entidad="conductores" />

      <div className="flex justify-end gap-3 mt-4 pt-4 border-t border-zinc-800">
        <Button
          variant="subtle"
          color="gray"
          radius="lg"
          size="xs"
          onClick={onCancel}
          classNames={{ root: "text-zinc-400 hover:bg-zinc-800" }}
        >
          Cancelar
        </Button>
        <Button
          type="submit"
          loading={loading}
          radius="lg"
          size="xs"
          leftSection={<IconUser size={16} />}
          className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-900/20"
        >
          Registrar Conductor
        </Button>
      </div>
    </form>
  );
};
