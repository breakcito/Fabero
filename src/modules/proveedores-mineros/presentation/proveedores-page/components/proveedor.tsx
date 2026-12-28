import { Badge, ActionIcon, Tooltip, Group, Text, Stack } from "@mantine/core";
import {
  IconBuildingBank,
  IconPencil,
  IconPower,
  IconMapPin,
  IconAddressBook,
  IconFlag,
} from "@tabler/icons-react";
import { DataTableEstandar } from "../../../../../presentation/utils/datatable-estandar";
import type { ProveedorResponse } from "../../../service/proveedores.responses";
import { EstadoBase } from "../../../../../shared/enums/_generic/estado-base";

interface Props {
  proveedores: ProveedorResponse[];
  loading: boolean;
  togglingIds: Record<number, boolean>;
  onOpenCuentas: (proveedor: ProveedorResponse) => void;
  onOpenConcesiones: (proveedor: ProveedorResponse) => void;
  onOpenContactos: (proveedor: ProveedorResponse) => void;
  onOpenPuntosPartida: (proveedor: ProveedorResponse) => void;
  onEdit: (proveedor: ProveedorResponse) => void;
  onDelete: (id: number) => void;
  onToggleEstado: (id: number, currentEstado: EstadoBase) => void;
}

export const Proveedor = ({
  proveedores,
  loading,
  togglingIds,
  onOpenCuentas,
  onOpenConcesiones,
  onOpenContactos,
  onOpenPuntosPartida,
  onEdit,
  onToggleEstado,
}: Props) => {
  return (
    <DataTableEstandar
      idAccessor="id_proveedor"
      records={proveedores}
      loading={loading}
      columns={[
        {
          accessor: "index",
          title: "#",
          textAlign: "center",
          width: 50,
          render: (_: ProveedorResponse, index: number) => index + 1,
        },
        {
          accessor: "razon_social",
          title: "Proveedor",
          width: 250,
          textAlign: "left",
          render: (r: ProveedorResponse) => (
            <Stack gap={2}>
              {/* La razón social se muestra COMPLETA: se envuelve en varias
                  líneas en vez de recortarse. */}
              <Text size="sm" fw={500}>
                {r.razon_social}
              </Text>
              <Group gap={6}>
                <Badge variant="light" color="indigo" size="sm" radius="md">
                  {r.tipo_entidad}
                </Badge>
                {r.ruc && (
                  <Badge variant="light" color="teal" size="sm" radius="md">
                    RUC: {r.ruc}
                  </Badge>
                )}
                {r.dni && (
                  <Badge variant="light" color="teal" size="sm" radius="md">
                    DNI: {r.dni}
                  </Badge>
                )}
              </Group>
            </Stack>
          ),
        },
        {
          accessor: "direccion",
          title: "Dirección",
          textAlign: "left",
          width: 220,
          render: (r: ProveedorResponse) => (
            <Tooltip
              label={r.direccion || ""}
              withArrow
              disabled={!r.direccion}
            >
              <Text size="sm">{r.direccion || "—"}</Text>
            </Tooltip>
          ),
        },
        {
          accessor: "telefono",
          title: "Teléfono/Correo",
          textAlign: "center",
          width: 180,
          render: (r: ProveedorResponse) => (
            <Stack gap={2}>
              <Text size="sm">{r.telefono || "—"}</Text>
              <Text size="sm">{r.correo || "—"}</Text>
            </Stack>
          ),
        },

        {
          accessor: "cantidad_puntos_partida",
          title: "Puntos de Partida",
          width: 180,
          textAlign: "center",
          render: (r: ProveedorResponse) => (
            <Group gap="xs" justify="center" wrap="nowrap">
              <Badge
                color={r.cantidad_puntos_partida > 0 ? "teal" : "gray"}
                variant="light"
                size="sm"
                radius="xl"
              >
                {r.cantidad_puntos_partida === 1
                  ? "1 punto"
                  : `${r.cantidad_puntos_partida} puntos`}
              </Badge>
              <Tooltip
                label="Gestionar Puntos de Partida"
                withArrow
                position="left"
              >
                <ActionIcon
                  variant="subtle"
                  color="teal"
                  radius="xl"
                  size="md"
                  onClick={() => onOpenPuntosPartida(r)}
                >
                  <IconFlag size={16} stroke={1.5} />
                </ActionIcon>
              </Tooltip>
            </Group>
          ),
        },
        {
          accessor: "cantidad_cuentas_bancarias",
          title: "Cuentas",
          width: 150,
          textAlign: "center",
          render: (r: ProveedorResponse) => (
            <Group gap="xs" justify="center" wrap="nowrap">
              <Badge
                color={r.cantidad_cuentas_bancarias > 0 ? "blue" : "gray"}
                variant="light"
                size="sm"
                radius="xl"
              >
                {r.cantidad_cuentas_bancarias === 1
                  ? "1 cuenta"
                  : `${r.cantidad_cuentas_bancarias} cuentas`}
              </Badge>
              <Tooltip label="Gestionar Cuentas" withArrow position="left">
                <ActionIcon
                  variant="subtle"
                  color="blue"
                  radius="xl"
                  size="sm"
                  onClick={() => onOpenCuentas(r)}
                >
                  <IconBuildingBank size={16} stroke={1.5} />
                </ActionIcon>
              </Tooltip>
            </Group>
          ),
        },

        {
          accessor: "cantidad_contactos",
          title: "Contactos",
          width: 150,
          textAlign: "center",
          render: (r: ProveedorResponse) => (
            <Group gap="xs" justify="center" wrap="nowrap">
              <Badge
                color={r.cantidad_contactos > 0 ? "indigo" : "gray"}
                variant="light"
                size="sm"
                radius="xl"
              >
                {r.cantidad_contactos === 1
                  ? "1 contacto"
                  : `${r.cantidad_contactos} contactos`}
              </Badge>
              <Tooltip label="Gestionar Contactos" withArrow position="left">
                <ActionIcon
                  variant="subtle"
                  color="indigo"
                  radius="xl"
                  size="sm"
                  onClick={() => onOpenContactos(r)}
                >
                  <IconAddressBook size={16} stroke={1.5} />
                </ActionIcon>
              </Tooltip>
            </Group>
          ),
        },

        {
          accessor: "estado",
          title: "Estado",
          width: 100,
          textAlign: "center",
          render: (r: ProveedorResponse) => (
            <Badge
              color={r.estado === EstadoBase.Activo ? "green" : "gray"}
              variant="light"
              size="sm"
              radius="lg"
            >
              {r.estado}
            </Badge>
          ),
        },
        {
          accessor: "acciones",
          title: "Acciones",
          width: 150,
          textAlign: "center",
          render: (r: ProveedorResponse) => {
            const isToggling = !!togglingIds[r.id_proveedor];
            return (
              <Group gap="xs" justify="center" wrap="nowrap">
                <Tooltip label="Gestionar Concesiones" withArrow>
                  <ActionIcon
                    variant="subtle"
                    color="teal"
                    radius="xl"
                    size="sm"
                    disabled={isToggling}
                    onClick={() => onOpenConcesiones(r)}
                  >
                    <IconMapPin size={16} stroke={1.5} />
                  </ActionIcon>
                </Tooltip>

                <Tooltip label="Editar Proveedor" withArrow>
                  <ActionIcon
                    variant="subtle"
                    color="blue"
                    radius="xl"
                    size="sm"
                    disabled={isToggling}
                    onClick={() => onEdit(r)}
                  >
                    <IconPencil size={16} stroke={1.5} />
                  </ActionIcon>
                </Tooltip>

                <Tooltip
                  label={
                    r.estado === EstadoBase.Activo
                      ? "Inactivar Proveedor"
                      : "Activar Proveedor"
                  }
                  withArrow
                >
                  <ActionIcon
                    variant="subtle"
                    color={r.estado === EstadoBase.Activo ? "orange" : "green"}
                    radius="xl"
                    size="sm"
                    loading={isToggling}
                    onClick={() =>
                      onToggleEstado(r.id_proveedor, r.estado as EstadoBase)
                    }
                  >
                    <IconPower size={16} stroke={1.5} />
                  </ActionIcon>
                </Tooltip>
              </Group>
            );
          },
        },
      ]}
    />
  );
};
