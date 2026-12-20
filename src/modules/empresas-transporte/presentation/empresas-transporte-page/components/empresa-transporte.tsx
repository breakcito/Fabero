import { Badge, ActionIcon, Tooltip, Group, Text } from "@mantine/core";
import { IconPencil, IconPower } from "@tabler/icons-react";
import { DataTableEstandar } from "../../../../../presentation/utils/datatable-estandar";
import type { EmpresaTransporteResponse } from "../../../service/empresas-transporte.responses";
import { EstadoBase } from "../../../../../shared/enums/_generic/estado-base";

interface Props {
  empresas: EmpresaTransporteResponse[];
  loading: boolean;
  togglingIds: Record<number, boolean>;
  onEdit: (empresa: EmpresaTransporteResponse) => void;
  onToggleEstado: (id: number, currentEstado: EstadoBase) => void;
}

export const EmpresaTransporte = ({
  empresas,
  loading,
  togglingIds,
  onEdit,
  onToggleEstado,
}: Props) => {
  return (
    <DataTableEstandar
      idAccessor="id"
      records={empresas}
      loading={loading}
      columns={[
        {
          accessor: "index",
          title: "#",
          textAlign: "center",
          width: 50,
          render: (_: EmpresaTransporteResponse, index: number) => index + 1,
        },
        {
          accessor: "razon_social",
          title: "Empresa",
          width: 300,
          textAlign: "left",
          render: (r: EmpresaTransporteResponse) => (
            <>
              <Text size="sm" fw={500} className="text-zinc-100">
                {r.razon_social}
              </Text>
              <Group gap={6} mt={2}>
                <Badge variant="dot" color="blue" size="sm">
                  {r.tipo_entidad}
                </Badge>
                {r.ruc && (
                  <Badge
                    variant="light"
                    color="blue"
                    size="sm"
                    radius="md"
                    className="font-mono w-fit"
                  >
                    RUC: {r.ruc}
                  </Badge>
                )}
                {r.dni && (
                  <Badge
                    variant="light"
                    color="grape"
                    size="sm"
                    radius="md"
                    className="font-mono w-fit"
                  >
                    DNI: {r.dni}
                  </Badge>
                )}
              </Group>
            </>
          ),
        },
        {
          accessor: "direccion",
          title: "Dirección",
          textAlign: "left",
          width: 300,
          render: (r: EmpresaTransporteResponse) => (
            <Text size="sm">{r.direccion || "—"}</Text>
          ),
        },
        {
          accessor: "telefono",
          title: "Teléfono",
          width: 160,
          render: (r: EmpresaTransporteResponse) => (
            <Text size="sm">{r.telefono || "—"}</Text>
          ),
        },
        {
          accessor: "correo",
          title: "Correo",
          width: 160,
          render: (r: EmpresaTransporteResponse) => (
            <Text size="sm" truncate title={r.correo || ""}>
              {r.correo || "—"}
            </Text>
          ),
        },
        {
          accessor: "estado",
          title: "Estado",
          width: 100,
          textAlign: "center",
          render: (r: EmpresaTransporteResponse) => (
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
          render: (r: EmpresaTransporteResponse) => {
            const isToggling = !!togglingIds[r.id];
            return (
              <Group gap="xs" justify="center" wrap="nowrap">
                <Tooltip label="Editar Empresa" withArrow>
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
                      ? "Inactivar Empresa"
                      : "Activar Empresa"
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
