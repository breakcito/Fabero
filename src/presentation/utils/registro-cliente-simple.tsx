import { useEffect, useMemo, useState } from "react";
import { TextInput, Button, Alert, SimpleGrid } from "@mantine/core";
import { IconBuildingFactory2, IconExclamationCircle } from "@tabler/icons-react";
import { AuxService } from "../../service/auxiliar.service";
import { useNotify } from "../../hooks/useNotify";
import {
  getCoincidencias,
  normalizeText as normalizarComparacion,
} from "../../shared/functions/get-coincidencias";
import type { RES_Cliente } from "../../service/responses/cliente";
import {
  AlertaCoincidencias,
  type CoincidenciaItem,
} from "./alerta-coincidencias";
import { InputCoincidencias } from "./input-coincidencias";
import z from "zod";

interface Props {
  onCancel: () => void;
  onSuccess: (cliente: RES_Cliente) => void;
  paraVentaMineral?: boolean;
}

const Schema_CrearCliente = z.object({
  razon_social: z
    .string()
    .min(1, "La razón social es requerida")
    .max(255, "La razón social no debe superar los 255 caracteres"),
  ruc: z.string().regex(/^\d{11}$/, "El RUC debe tener exactamente 11 dígitos"),
  telefono: z.string().max(50).optional().or(z.literal("")),
  correo: z
    .string()
    .max(100)
    .email("El correo ingresado no es válido")
    .optional()
    .or(z.literal("")),
  direccion: z.string().max(255).optional().or(z.literal("")),
});

export const RegistroClienteSimple = ({
  onCancel,
  onSuccess,
  paraVentaMineral = false,
}: Props) => {
  const [razonSocial, setRazonSocial] = useState("");
  const [ruc, setRuc] = useState("");
  const [telefono, setTelefono] = useState("");
  const [correo, setCorreo] = useState("");
  const [direccion, setDireccion] = useState("");
  const [clientesExistentes, setClientesExistentes] = useState<RES_Cliente[]>(
    [],
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { notifySuccess, notifyError } = useNotify();

  useEffect(() => {
    let active = true;
    AuxService.get_clientes()
      .then((res) => {
        if (active) setClientesExistentes(res.data ?? []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const coincidenciasRazon = useMemo<CoincidenciaItem[]>(() => {
    const query = razonSocial.trim();
    if (query.length < 2 || clientesExistentes.length === 0) return [];
    const norm = normalizarComparacion(query);
    return getCoincidencias(clientesExistentes, query, {
      keys: ["razon_social"],
      fuseThreshold: 0.3,
    }).map((r) => ({
      key: r.item.id_cliente,
      label: r.item.razon_social,
      detalle: r.item.ruc ? `RUC: ${r.item.ruc}` : null,
      esExacto:
        Boolean(norm) && normalizarComparacion(r.item.razon_social) === norm,
    }));
  }, [clientesExistentes, razonSocial]);

  const coincidenciasRuc = useMemo<CoincidenciaItem[]>(() => {
    const query = ruc.trim();
    if (query.length < 2 || clientesExistentes.length === 0) return [];
    const norm = normalizarComparacion(query);
    return getCoincidencias(clientesExistentes, query, {
      keys: ["ruc"],
      fuseThreshold: 0.15,
    }).map((r) => ({
      key: r.item.id_cliente,
      label: r.item.razon_social,
      detalle: r.item.ruc ? `RUC: ${r.item.ruc}` : null,
      esExacto: Boolean(norm) && normalizarComparacion(r.item.ruc) === norm,
    }));
  }, [clientesExistentes, ruc]);

  const coincidencias = useMemo<CoincidenciaItem[]>(() => {
    const map = new Map<string | number, CoincidenciaItem>();
    for (const item of [...coincidenciasRazon, ...coincidenciasRuc]) {
      const prev = map.get(item.key);
      map.set(
        item.key,
        prev
          ? { ...item, esExacto: Boolean(prev.esExacto || item.esExacto) }
          : item,
      );
    }
    return Array.from(map.values());
  }, [coincidenciasRazon, coincidenciasRuc]);

  const fieldClasses = {
    input:
      "bg-zinc-900/50 border-zinc-800 focus:border-zinc-300 focus:ring-1 focus:ring-zinc-300 text-white placeholder:text-zinc-500 transition-all",
    label: "text-zinc-300 mb-1 font-medium",
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const validation = Schema_CrearCliente.safeParse({
      razon_social: razonSocial.trim(),
      ruc: ruc.trim(),
      telefono: telefono.trim(),
      correo: correo.trim(),
      direccion: direccion.trim(),
    });

    if (!validation.success) {
      setError(validation.error.issues[0].message);
      return;
    }

    setLoading(true);
    try {
      const created = await AuxService.crear_cliente({
        ruc: validation.data.ruc,
        razon_social: validation.data.razon_social,
        telefono: validation.data.telefono || undefined,
        correo: validation.data.correo || undefined,
        direccion: validation.data.direccion || undefined,
        para_venta_mineral: paraVentaMineral,
      });
      notifySuccess("Cliente registrado exitosamente");
      onSuccess(created);
    } catch (err: unknown) {
      console.error(err);
      const axiosError = err as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      const msg =
        axiosError.response?.data?.message ||
        axiosError.message ||
        "Error al registrar el cliente";
      notifyError(msg);
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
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

      <InputCoincidencias items={coincidenciasRazon} entidad="Clientes">
        <TextInput
          label="Razón Social"
          placeholder="Ej. Planta Minera S.A.C."
          radius="lg"
          size="xs"
          required
          value={razonSocial}
          onChange={(e) => {
            setRazonSocial(e.target.value);
            if (error) setError(null);
          }}
          classNames={fieldClasses}
        />
      </InputCoincidencias>

      <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
        <InputCoincidencias items={coincidenciasRuc} entidad="Clientes">
          <TextInput
            label="RUC"
            placeholder="Ej. 20123456789"
            radius="lg"
            size="xs"
            maxLength={11}
            required
            value={ruc}
            onChange={(e) => {
              const val = e.target.value.replace(/\D/g, "");
              setRuc(val);
              if (error) setError(null);
            }}
            classNames={fieldClasses}
          />
        </InputCoincidencias>
        <TextInput
          label="Teléfono"
          placeholder="Ej. 987654321"
          radius="lg"
          size="xs"
          maxLength={50}
          value={telefono}
          onChange={(e) => setTelefono(e.target.value)}
          classNames={fieldClasses}
        />
      </SimpleGrid>

      <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
        <TextInput
          label="Correo"
          placeholder="Ej. contacto@planta.com"
          radius="lg"
          size="xs"
          maxLength={100}
          value={correo}
          onChange={(e) => {
            setCorreo(e.target.value);
            if (error) setError(null);
          }}
          classNames={fieldClasses}
        />
        <TextInput
          label="Dirección"
          placeholder="Ej. Av. Principal 123, Lima"
          radius="lg"
          size="xs"
          maxLength={255}
          value={direccion}
          onChange={(e) => setDireccion(e.target.value.toUpperCase())}
          classNames={fieldClasses}
        />
      </SimpleGrid>

      <AlertaCoincidencias items={coincidencias} entidad="clientes" />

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
          leftSection={<IconBuildingFactory2 size={16} />}
          className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-900/20"
        >
          Registrar Cliente
        </Button>
      </div>
    </form>
  );
};
