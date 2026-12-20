import { Text, Badge, Group, ActionIcon, Tooltip } from "@mantine/core";
import {
  IconBan,
  IconBuildingSkyscraper,
  IconCircleCheck,
  IconEye,
} from "@tabler/icons-react";
import { DataTableEstandar } from "../../../../presentation/utils/datatable-estandar";
import { mostrarConfirmacion } from "../../../../presentation/utils/modal-confirmacion";
import type {
  DespachoListItem,
} from "../../service/programacion-despachos.responses";
import { formatNumber } from "../../../../shared/functions/formatNumber";

interface Props {
  despachos: DespachoListItem[];
  loading: boolean;
  onRowClick?: (record: DespachoListItem) => void;
  onVerDetalle: (idDespacho: number) => void;
  onAnularDespacho: (idDespacho: number) => void;
  onFinalizarDespacho: (idDespacho: number) => void;
  togglingIds: Record<number, boolean>;
  finalizandoIds: Record<number, boolean>;
}

const formatFecha = (fechaStr: string | null | undefined) => {
  if (!fechaStr) return "—";
  try {
    const date = new Date(fechaStr.replace(" ", "T"));
    if (isNaN(date.getTime())) return fechaStr;
    const pad = (num: number) => num.toString().padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  } catch {
    return fechaStr;
  }
};

export const TablaDespachos = ({
  despachos,
  loading,
  onRowClick,
  onVerDetalle,
  onAnularDespacho,
  onFinalizarDespacho,
  togglingIds,
  finalizandoIds,
}: Props) => {
  return (
    <DataTableEstandar
      idAccessor="id"
      records={despachos}
      loading={loading}
      onRowClick={onRowClick ? ((record: DespachoListItem) => onRowClick(record)) : undefined}
      columns={[
        {
          accessor: "correlativo",
          title: "Correlativo",
          width: 160,
          textAlign: "center",
          render: (r: DespachoListItem) => (
            <span className="inline-flex items-center justify-center bg-yellow-500/10 text-yellow-400 border border-yellow-500/20 px-2.5 py-0.5 rounded-md font-bold text-xs tracking-wider font-mono">
              {r.correlativo}
            </span>
          ),
        },
        {
          accessor: "cliente_razon_social",
          title: "Cliente",
          width: 240,
          textAlign: "center",
          render: (r: DespachoListItem) => (
            <div className="flex flex-col items-center gap-0.5 w-full text-center">
              <Text size="sm" className="text-zinc-200" fw={500}>
                {r.cliente_razon_social}
              </Text>
              <Text size="xs" className="text-zinc-500">
                {r.cliente_ruc}
              </Text>
              {r.punto_destino_direccion && (
                <Text size="11px" className="text-zinc-400 line-clamp-1">
                  {r.punto_destino_direccion}
                </Text>
              )}
            </div>
          ),
        },
        {
          accessor: "empresa_razon_social",
          title: "Empresa",
          width: 220,
          textAlign: "center",
          render: (r: DespachoListItem) => (
            <div className="flex flex-col items-center gap-0.5 w-full text-center">
              <Group gap={4} justify="center" wrap="nowrap">
                <IconBuildingSkyscraper size={14} className="text-teal-400" />
                <Text size="sm" className="text-zinc-200" fw={500}>
                  {r.empresa_razon_social ?? "—"}
                </Text>
              </Group>
            </div>
          ),
        },
        {
          accessor: "peso_total_tomado",
          title: "Peso Total",
          width: 170,
          textAlign: "center",
          render: (r: DespachoListItem) => {
            const tomado = r.peso_total_tomado ?? 0;
            const pendiente = r.peso_total_pendiente ?? 0;
            const distribuido = Math.max(tomado - pendiente, 0);
            return (
              <div className="flex flex-col items-center gap-0.5 w-full text-center font-mono">
                <Text size="sm" className="text-zinc-200" fw={600}>
                  {formatNumber(tomado, 3)} KG
                </Text>
                <Text size="11px" className="text-zinc-500">
                  Pendiente: <span className="text-amber-400">{formatNumber(pendiente, 3)} KG</span>
                </Text>
                <Text size="11px" className="text-emerald-400">
                  Programado: {formatNumber(distribuido, 3)} KG
                </Text>
              </div>
            );
          },
        },
        {
          accessor: "total_distribuciones",
          title: "Unidades",
          width: 110,
          textAlign: "center",
          render: (r: DespachoListItem) => (
            <Badge color="indigo" variant="light" radius="md" size="sm">
              {r.total_distribuciones ?? 0}
            </Badge>
          ),
        },
        {
          accessor: "created_at",
          title: "Registrado",
          width: 170,
          textAlign: "center",
          render: (r: DespachoListItem) => (
            <div className="flex flex-col items-center gap-0.5 w-full text-center">
              <Text size="xs" className="text-zinc-300" fw={500}>
                {formatFecha(r.created_at)}
              </Text>
              <Text size="11px" className="text-zinc-500">
                {r.empleado_registro_nombre ?? "—"}
              </Text>
            </div>
          ),
        },
        {
          accessor: "es_anulado",
          title: "Estado",
          width: 170,
          textAlign: "center",
          render: (r: DespachoListItem) => {
            if (r.es_anulado) {
              return (
                <Badge color="red" variant="light" radius="md" size="sm">
                  Anulado
                </Badge>
              );
            }
            if (r.esta_finalizado) {
              return (
                <div className="flex flex-col items-center gap-0.5">
                  <Badge color="teal" variant="light" radius="md" size="sm">
                    Finalizado
                  </Badge>
                  <Text size="10px" className="text-zinc-400">
                    {r.empleado_fin_nombre ?? "—"}
                  </Text>
                  {r.fecha_hora_fin && (
                    <Text size="10px" className="text-zinc-500 font-mono">
                      {formatFecha(r.fecha_hora_fin)}
                    </Text>
                  )}
                </div>
              );
            }
            return (
              <Badge color="indigo" variant="light" radius="md" size="sm">
                Activo
              </Badge>
            );
          },
        },
        {
          accessor: "acciones",
          title: "Acciones",
          width: 150,
          textAlign: "center",
          render: (r: DespachoListItem) => (
            <Group gap={6} justify="center" wrap="nowrap">
              <Tooltip label="Ver detalle" withArrow>
                <ActionIcon
                  variant="light"
                  color="indigo"
                  radius="lg"
                  size="md"
                  onClick={() => onVerDetalle(r.id)}
                >
                  <IconEye size={16} />
                </ActionIcon>
              </Tooltip>
              <Tooltip
                label={
                  r.es_anulado
                    ? "El despacho está anulado"
                    : r.esta_finalizado
                      ? "El despacho ya fue finalizado"
                      : "Finalizar Despacho"
                }
                withArrow
              >
                <ActionIcon
                  variant="light"
                  color="teal"
                  radius="lg"
                  size="md"
                  disabled={r.es_anulado || r.esta_finalizado}
                  loading={!!finalizandoIds[r.id]}
                  onClick={() => {
                    mostrarConfirmacion({
                      title: "Finalizar Despacho",
                      message: `¿Confirmas que deseas finalizar el despacho ${r.correlativo}? Esta acción registrará tu usuario como responsable del cierre.`,
                      confirmLabel: "Finalizar Despacho",
                      cancelLabel: "Cancelar",
                      onConfirm: () => onFinalizarDespacho(r.id),
                    });
                  }}
                >
                  <IconCircleCheck size={16} />
                </ActionIcon>
              </Tooltip>
              <Tooltip
                label={
                  r.es_anulado
                    ? "El despacho está anulado"
                    : r.esta_finalizado
                      ? "No se puede anular un despacho finalizado"
                      : (r.total_distribuciones ?? 0) === 0
                        ? "No se puede anular sin unidades"
                        : "Anular despacho"
                }
                withArrow
              >
                <ActionIcon
                  variant="light"
                  color="red"
                  radius="lg"
                  size="md"
                  disabled={
                    r.es_anulado ||
                    r.esta_finalizado ||
                    (r.total_distribuciones ?? 0) === 0
                  }
                  loading={!!togglingIds[r.id]}
                  onClick={() => onAnularDespacho(r.id)}
                >
                  <IconBan size={16} />
                </ActionIcon>
              </Tooltip>
            </Group>
          ),
        },
      ]}
    />
  );
};
