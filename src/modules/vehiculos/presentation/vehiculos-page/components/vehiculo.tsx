import { Badge, ActionIcon, Tooltip, Group, Text } from "@mantine/core";
import { IconPencil, IconPower } from "@tabler/icons-react";
import { DataTableEstandar } from "../../../../../presentation/utils/datatable-estandar";
import type { VehiculoResponse } from "../../../service/vehiculos.responses";
import { EstadoBase } from "../../../../../shared/enums/_generic/estado-base";

interface Props {
  vehiculos: VehiculoResponse[];
  loading: boolean;
  togglingIds: Record<number, boolean>;
  onEdit: (vehiculo: VehiculoResponse) => void;
  onToggleEstado: (id: number, currentEstado: EstadoBase) => void;
}

export const Vehiculo = ({
  vehiculos,
  loading,
  togglingIds,
  onEdit,
  onToggleEstado,
}: Props) => {
  const formatNumber = (num: number) => {
    return new Intl.NumberFormat("es-PE").format(num);
  };

  return (
    <DataTableEstandar
      idAccessor="id"
      records={vehiculos}
      loading={loading}
      columns={[
        {
          accessor: "index",
          title: "#",
          textAlign: "center",
          width: 50,
          render: (_: VehiculoResponse, index: number) => index + 1,
        },
        {
          accessor: "placa",
          title: "Placa",
          width: 100,
          textAlign: "center",
          render: (r: VehiculoResponse) => (
            <Badge size="sm" variant="outline" color={"white"}>
              {r.placa}
            </Badge>
          ),
        },
        {
          accessor: "tipo_vehiculo_nombre",
          title: "Tipo / Marca",
          width: 120,
          render: (r: VehiculoResponse) => (
            <div>
              <Text size="sm" fw={500}>
                Tipo: {r.tipo_vehiculo_nombre || "-"}
              </Text>
              <Text size="xs" c={"gray.5"}>
                Marca: {r.marca_nombre || "-"}
              </Text>
            </div>
          ),
        },
        {
          accessor: "numero_constancia_mtc",
          title: "Constancia MTC",
          width: 120,
          render: (r: VehiculoResponse) => (
            <Text size="xs" className="text-zinc-400">
              {r.numero_constancia_mtc || "—"}
            </Text>
          ),
        },
        {
          accessor: "empresa_transporte_razon_social",
          title: "Empresa de Transporte",
          width: 250,
          render: (r: VehiculoResponse) => (
            <div>
              <Text size="sm" title={r.empresa_transporte_razon_social}>
                {r.empresa_transporte_razon_social}
              </Text>
              <Text size="xs" c={"teal.5"}>
                RUC: {r.empresa_transporte_ruc}
              </Text>
            </div>
          ),
        },
        {
          accessor: "pesos",
          title: "Capacidad / Tara",
          width: 150,
          render: (r: VehiculoResponse) => (
            <div>
              <Text size="xs" className="text-zinc-300">
                Cap.:{" "}
                <strong className="text-yellow-400">
                  {formatNumber(r.capacidad / 1000)} t
                </strong>
              </Text>
              <Text size="xs" className="text-zinc-300">
                Tara: {formatNumber(r.tara / 1000)} t
              </Text>
            </div>
          ),
        },
        {
          accessor: "dimensiones",
          title: "Dimensiones (L x An x Al)",
          width: 150,
          render: (r: VehiculoResponse) => {
            const hasDim =
              r.largo !== null || r.ancho !== null || r.alto !== null;
            return (
              <Text size="xs">
                {hasDim
                  ? `${r.largo || "—"} x ${r.ancho || "—"} x ${r.alto || "—"} m`
                  : "—"}
              </Text>
            );
          },
        },

        {
          accessor: "estado",
          title: "Estado",
          width: 100,
          textAlign: "center",
          render: (r: VehiculoResponse) => (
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
          width: 120,
          textAlign: "center",
          render: (r: VehiculoResponse) => {
            const isToggling = !!togglingIds[r.id];
            return (
              <Group gap="xs" justify="center" wrap="nowrap">
                <Tooltip label="Editar Vehículo" withArrow>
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
                      ? "Inactivar Vehículo"
                      : "Activar Vehículo"
                  }
                  withArrow
                >
                  <ActionIcon
                    variant="subtle"
                    color={r.estado === EstadoBase.Activo ? "orange" : "green"}
                    radius="xl"
                    size="sm"
                    loading={isToggling}
                    onClick={() => onToggleEstado(r.id, r.estado)}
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
