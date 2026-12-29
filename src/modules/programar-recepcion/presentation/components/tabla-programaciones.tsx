import {
  Text,
  Badge,
  Group,
  ActionIcon,
  Tooltip,
  Stack,
  Divider,
} from "@mantine/core";
import { IconEdit, IconEye } from "@tabler/icons-react";
import { DataTableEstandar } from "../../../../presentation/utils/datatable-estandar";
import { EstadoUnidad } from "../../../../shared/enums/_generic/estado-unidad";
import type { ProgramacionListItem } from "../../service/programar-recepcion.responses";

interface Props {
  programaciones: ProgramacionListItem[];
  loading: boolean;
  onEditar: (programacion: ProgramacionListItem) => void;
  onVerTicket: (programacion: ProgramacionListItem) => void;
  editandoId?: number | null;
  viendoTicketId?: number | null;
}

const formatFecha = (fechaStr: string | null | undefined) => {
  if (!fechaStr) return "—";
  try {
    const date = new Date(fechaStr.replace(" ", "T"));
    if (isNaN(date.getTime())) return fechaStr;

    const pad = (num: number) => num.toString().padStart(2, "0");
    const yyyy = date.getFullYear();
    const mm = pad(date.getMonth() + 1);
    const dd = pad(date.getDate());
    const hh = pad(date.getHours());
    const min = pad(date.getMinutes());
    return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
  } catch {
    return fechaStr;
  }
};

const tipoIngresoColor = (tipo: string | null): string => {
  if (tipo === "Recepción de Mineral") return "grape";
  if (tipo === "Despacho de Mineral") return "emerald";
  if (tipo === "Otros Servicios") return "blue";
  return "gray";
};

export const TablaProgramaciones = ({
  programaciones,
  loading,
  onEditar,
  onVerTicket,
  editandoId,
  viendoTicketId,
}: Props) => {
  return (
    <DataTableEstandar
      idAccessor="id"
      records={programaciones}
      loading={loading}
      columns={[
        {
          accessor: "index",
          title: "#",
          textAlign: "center",
          width: 50,
        },
        {
          accessor: "vehiculo_placa",
          title: "Vehículo",
          width: 140,
          textAlign: "center",
          render: (r: ProgramacionListItem) => {
            if (!r.vehiculo_placa) {
              return (
                <Text size="xs" className="text-zinc-400 italic">
                  (sin asignar)
                </Text>
              );
            }
            return (
              <div className="inline-flex items-center justify-center bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 px-2 py-0.5 rounded-md font-bold text-xs tracking-wider uppercase font-mono">
                {r.vehiculo_placa}
              </div>
            );
          },
        },
        {
          accessor: "tipo_ingreso",
          title: "Tipo",
          width: 200,
          textAlign: "center",
          render: (r: ProgramacionListItem) => (
            <Stack gap={2} align="center">
              {r.tipo_ingreso ? (
                <Badge
                  color={tipoIngresoColor(r.tipo_ingreso)}
                  variant="light"
                  radius="lg"
                  size="sm"
                >
                  {r.tipo_ingreso}
                </Badge>
              ) : (
                <Text size="xs" fs="italic">
                  Sin definir
                </Text>
              )}
              {r.despacho_correlativo && (
                <Text size="xs" className="font-mono text-emerald-300">
                  Despacho: {r.despacho_correlativo}
                </Text>
              )}
            </Stack>
          ),
        },
        {
          accessor: "estado_unidad",
          title: "Estado",
          width: 150,
          textAlign: "center",
          render: (r: ProgramacionListItem) => {
            if (!r.estado) {
              return (
                <Text size="xs" className="italic" c={"dimmed"}>
                  Esperando llegada...
                </Text>
              );
            }
            const enPlanta = r.estado === EstadoUnidad.EnPlanta;
            return (
              <Badge
                color={enPlanta ? "teal" : "orange"}
                variant="light"
                radius="lg"
                size="sm"
              >
                {r.estado}
              </Badge>
            );
          },
        },
        {
          accessor: "ticket_correlativo",
          title: "Ticket",
          width: 120,
          textAlign: "center",
          render: (r: ProgramacionListItem) => {
            const tieneTicket = Boolean(
              r.id_ticket_recepcion_unidades && r.ticket_correlativo,
            );
            return (
              <Group gap={6} justify="center" wrap="nowrap">
                <Text
                  size="xs"
                  className="font-mono font-bold text-white"
                  title={r.ticket_correlativo ?? undefined}
                >
                  {r.ticket_correlativo ?? "—"}
                </Text>
                <Tooltip
                  label={
                    tieneTicket
                      ? "Ver ticket de ingreso"
                      : "El ticket de ingreso se genera al confirmar la llegada"
                  }
                  withArrow
                >
                  <ActionIcon
                    variant="light"
                    color="indigo"
                    radius="lg"
                    size="sm"
                    disabled={!tieneTicket}
                    loading={viendoTicketId === r.id}
                    onClick={() => onVerTicket(r)}
                  >
                    <IconEye size={14} />
                  </ActionIcon>
                </Tooltip>
              </Group>
            );
          },
        },
        {
          accessor: "guias",
          title: "Guías",
          width: 230,
          textAlign: "left",
          render: (r: ProgramacionListItem) => {
            const idsVistos = new Set<number>();
            const guias = [...(r.guias ?? []), ...(r.guias_salida ?? [])].filter(
              (g) => {
                if (!g.id) return true;
                if (idsVistos.has(g.id)) return false;
                idsVistos.add(g.id);
                return true;
              },
            );
            if (guias.length === 0) {
              return (
                <Text size="xs" className="text-zinc-400 italic">
                  —
                </Text>
              );
            }

            return (
              <Stack gap={4}>
                {guias.map((g, idx) => {
                  const emisor = g.cliente_emisor_razon_social
                    ? {
                        tipo: "Cliente",
                        color: "teal",
                        nombre: g.cliente_emisor_razon_social,
                      }
                    : g.proveedor_emisor_razon_social
                      ? {
                          tipo: "Proveedor",
                          color: "orange",
                          nombre: g.proveedor_emisor_razon_social,
                        }
                      : g.empresa_emisora_razon_social
                        ? {
                            tipo: "Empresa",
                            color: "violet",
                            nombre: g.empresa_emisora_razon_social,
                          }
                        : null;
                  const momentoLabel =
                    g.momento === "Salida" ? "Salida" : "Entrada";
                  const momentoColor =
                    g.momento === "Salida" ? "teal" : "blue";

                  return (
                    <div
                      key={g.id || `g-${idx}`}
                      className="flex flex-col gap-0.5"
                    >
                      {emisor ? (
                        <Stack gap={4}>
                          <Group gap={4} wrap="wrap">
                            <Badge
                              size="sm"
                              radius={"sm"}
                              variant="light"
                              color={emisor.color}
                            >
                              {emisor.tipo}
                            </Badge>
                            <Badge
                              size="sm"
                              radius={"sm"}
                              variant="outline"
                              color={momentoColor}
                            >
                              {momentoLabel}
                            </Badge>
                          </Group>
                          <Text size="xs" fw={800} c={"white"}>
                            {emisor.nombre}
                          </Text>
                        </Stack>
                      ) : (
                        <Badge
                          size="sm"
                          radius={"sm"}
                          variant="outline"
                          color={momentoColor}
                        >
                          {momentoLabel}
                        </Badge>
                      )}

                      <Text size="xs">
                        Rem:{" "}
                        <span className="font-semibold text-teal-300">
                          {g.guia_remitente || "—"}
                        </span>
                      </Text>

                      <Text size="xs">
                        Trans:{" "}
                        <span className="font-semibold text-blue-400">
                          {g.guia_transportista || "—"}
                        </span>
                      </Text>

                      {idx < guias.length - 1 && <Divider my={4} w={"80%"} />}
                    </div>
                  );
                })}
              </Stack>
            );
          },
        },

        {
          accessor: "empresa_transporte_razon_social",
          title: "Transportista",
          width: 200,
          textAlign: "left",
          render: (r: ProgramacionListItem) => (
            <Text size="xs" fw={600}>
              {r.empresa_transporte_razon_social ?? "—"}
            </Text>
          ),
        },
        {
          accessor: "conductor_nombre_completo",
          title: "Conductor",
          width: 200,
          textAlign: "left",
          render: (r: ProgramacionListItem) => (
            <div className="flex flex-col gap-0.5">
              <Text
                size="xs"
                className="text-white"
                fw={600}
                truncate
                title={r.conductor_nombre_completo ?? ""}
              >
                {r.conductor_nombre_completo ?? "—"}
              </Text>
              <Text size="xs" className="text-zinc-300">
                Licencia: {r.conductor_numero_licencia ?? "—"}
              </Text>
            </div>
          ),
        },
        {
          accessor: "fecha_estimada_llegada",
          title: "Fechas",
          width: 200,
          textAlign: "left",
          render: (r: ProgramacionListItem) => (
            <div className="flex flex-col gap-2">
              <Text size="xs" fw={600}>
                Ingreso:{" "}
                {formatFecha(r.fecha_hora_ingreso || r.fecha_estimada_llegada)}{" "}
                {r.fecha_hora_ingreso ? "" : "(Estimado)"}
              </Text>
              <Text size="xs" fw={600}>
                Salida: {formatFecha(r.fecha_hora_salida)}
              </Text>
              <Text size="xs">
                Autorizó: {r.empleado_autoriza_nombre ?? "—"}
              </Text>
            </div>
          ),
        },

        {
          accessor: "acciones",
          title: "Acciones",
          width: 90,
          textAlign: "center",
          render: (r: ProgramacionListItem) => (
            <Tooltip
              label={
                r.id_empleado_recepcion
                  ? "La programación ya fue confirmada y no admite cambios"
                  : "Editar programación"
              }
              withArrow
            >
              <ActionIcon
                variant="light"
                color="indigo"
                radius="lg"
                size="sm"
                disabled={Boolean(r.id_empleado_recepcion)}
                loading={editandoId === r.id}
                onClick={() => onEditar(r)}
              >
                <IconEdit size={15} />
              </ActionIcon>
            </Tooltip>
          ),
        },
      ]}
    />
  );
};
