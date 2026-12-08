import { useState } from "react";
import {
  Button,
  TextInput,
  Select,
  Stack,
  Text,
  Badge,
  ActionIcon,
  Box,
  Group,
  Tooltip,
} from "@mantine/core";
import {
  PlusIcon,
  BriefcaseIcon,
  ArrowsRightLeftIcon,
  PencilSquareIcon,
} from "@heroicons/react/24/outline";
import { DataTableEstandar } from "../../../presentation/utils/datatable-estandar";
import type { RES_Area, RES_Cargo } from "../service/organigrama.responses";
import { IconX } from "@tabler/icons-react";
import { EstadoBase } from "../../../shared/enums/_generic/estado-base";

interface Props {
  areaNombre: string;
  areas: RES_Area[];
  cargos: RES_Cargo[];
  loading: boolean;
  nombre: string;
  setNombre: (v: string) => void;
  idArea: string | null;
  setIdArea: (v: string | null) => void;
  /** Cargo en edición (null si el formulario es de alta). */
  editando: RES_Cargo | null;
  loadingGuardar: boolean;
  onSave: () => void;
  onCancelEdit: () => void;
  onEdit: (cargo: RES_Cargo) => void;
  error: string;
  onToggleStatus: (id: number) => Promise<void>;
}

const inputClasses = {
  input:
    "bg-zinc-900/50 border-zinc-800 focus:border-zinc-300 focus:ring-1 focus:ring-zinc-300 text-white placeholder:text-zinc-500 transition-all",
};

export const ListaCargos = ({
  areaNombre,
  areas,
  cargos,
  loading,
  nombre,
  setNombre,
  idArea,
  setIdArea,
  editando,
  loadingGuardar,
  onSave,
  onCancelEdit,
  onEdit,
  error,
  onToggleStatus,
}: Props) => {
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const handleToggle = async (id: number) => {
    setUpdatingId(id);
    await onToggleStatus(id);
    setUpdatingId(null);
  };

  const columns = [
    {
      accessor: "index",
      title: "#",
      width: 60,
      textAlign: "center" as const,
    },
    {
      accessor: "nombre",
      title: "Cargo",
      render: (cargo: RES_Cargo) => (
        <Text size="sm" fw={600} className="text-zinc-200">
          {cargo.nombre}
        </Text>
      ),
    },
    {
      accessor: "estado",
      title: "Estado",
      width: 120,
      render: (cargo: RES_Cargo) => {
        const isActive = cargo.estado === "Activo";
        return (
          <Badge
            size="sm"
            variant="light"
            color={isActive ? "green" : "gray"}
            radius="sm"
          >
            {cargo.estado}
          </Badge>
        );
      },
    },
    {
      accessor: "id_cargo",
      title: "Acciones",
      textAlign: "right" as const,
      width: 100,
      render: (cargo: RES_Cargo) => {
        const isUpdating = updatingId === cargo.id_cargo;
        return (
          <Group justify="flex-end" gap={4}>
            <Tooltip label="Editar Cargo" position="left" withArrow>
              <ActionIcon
                variant="subtle"
                color="zinc"
                size="sm"
                onClick={() => onEdit(cargo)}
                disabled={isUpdating}
              >
                <PencilSquareIcon className="w-4 h-4" />
              </ActionIcon>
            </Tooltip>
            <Tooltip
              label={
                cargo.estado == EstadoBase.Activo ? "Desactivar" : "Activar"
              }
              position="left"
              withArrow
            >
              <ActionIcon
                variant="subtle"
                color={cargo.estado == EstadoBase.Activo ? "teal" : "red"}
                size="sm"
                loading={isUpdating}
                disabled={isUpdating}
                onClick={() => handleToggle(cargo.id_cargo)}
              >
                <ArrowsRightLeftIcon className="w-4 h-4" />
              </ActionIcon>
            </Tooltip>
          </Group>
        );
      },
    },
  ];

  return (
    <Stack gap="lg" className="animate-fade-in">
      {/* SECCIÓN REGISTRO / EDICIÓN */}
      <Stack
        gap="md"
        className="p-4 border border-zinc-800 bg-zinc-900/40 rounded-xl"
      >
        <Group gap="sm" align="center">
          <Box className="w-8 h-8 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0">
            <BriefcaseIcon className="w-4 h-4 text-indigo-400" />
          </Box>
          <Stack gap={0}>
            <Text
              size="xs"
              fw={700}
              className="text-zinc-300 uppercase tracking-wider"
            >
              {editando ? "Editar Cargo" : "Nuevo Cargo"}
            </Text>
            <Text size="xs" className="text-zinc-300">
              {editando ? `Cargo: ${editando.nombre}` : `Área: ${areaNombre}`}
            </Text>
          </Stack>
        </Group>

        <Group align="flex-end" gap="xs" wrap="nowrap">
          <TextInput
            label="Nombre"
            placeholder="Ingresar nombre del cargo..."
            className="flex-1"
            radius="lg"
            classNames={{
              ...inputClasses,
              label: "text-zinc-300 mb-1 font-medium text-xs ml-1",
            }}
            value={nombre}
            onChange={(e) => setNombre(e.currentTarget.value)}
            disabled={loadingGuardar}
          />

          {editando && (
            <Select
              label="Área"
              className="shrink-0"
              radius="lg"
              size="sm"
              classNames={{
                ...inputClasses,
                label: "text-zinc-300 mb-1 font-medium text-xs ml-1",
              }}
              data={areas.map((a) => ({
                value: a.id_area.toString(),
                label: a.nombre,
              }))}
              value={idArea}
              onChange={setIdArea}
              searchable
              disabled={loadingGuardar}
              comboboxProps={{ withinPortal: true }}
            />
          )}

          <Button
            size="sm"
            variant="filled"
            leftSection={editando ? null : <PlusIcon className="w-4 h-4" />}
            className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-900/20 px-6 h-9 shrink-0 flex items-center"
            radius="lg"
            onClick={onSave}
            loading={loadingGuardar}
            disabled={!nombre.trim() || (!!editando && !idArea)}
          >
            {editando ? "Guardar" : "Añadir"}
          </Button>

          {editando && (
            <Tooltip label="Cancelar" withArrow className="relative bottom-1">
              <ActionIcon
                size="md"
                variant="subtle"
                className="text-zinc-400 hover:text-white shrink-0"
                radius="lg"
                onClick={onCancelEdit}
                disabled={loadingGuardar}
                aria-label="Cancelar"
              >
                <IconX size={18} />
              </ActionIcon>
            </Tooltip>
          )}
        </Group>

        {error && (
          <Text size="xs" className="text-red-400 font-medium px-1">
            {error}
          </Text>
        )}
      </Stack>

      {/* SECCIÓN TABLA DE CARGOS */}
      <Stack gap="xs">
        <Text
          size="xs"
          fw={700}
          className="text-zinc-500 uppercase tracking-widest px-1"
        >
          Lista de Cargos Registrados
        </Text>
        <DataTableEstandar
          idAccessor="id_cargo"
          columns={columns}
          records={cargos}
          loading={loading}
          initialPageSize={10}
        />
      </Stack>
    </Stack>
  );
};
