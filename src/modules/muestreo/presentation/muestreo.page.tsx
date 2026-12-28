import { useState, useCallback, useEffect } from "react";
import { Text, Badge, Button, Stack } from "@mantine/core";
import { IconCheck } from "@tabler/icons-react";
import { useTitlePage } from "../../../hooks/useTitlePage";
import { DataTableEstandar } from "../../../presentation/utils/datatable-estandar";
import { RefreshButton } from "../../../presentation/utils/refresh-button";
import { LimpiarFiltrosButton } from "../../../presentation/utils/limpiar-filtros-button";
import {
  DateRangeFilter,
  defaultFechaInicio,
  defaultFechaFin,
} from "../../../presentation/utils/filtro-rango-fechas";
import { useMuestreo } from "../hooks/useMuestreo";
import { ModalConfirmarMuestreo } from "./components/modal-confirmar-muestreo";
import type { DTO_ConfirmarMuestreo } from "../service/muestreo.requests";
import type { RES_LoteMuestreo } from "../service/muestreo.responses";

/** Rango inicial del filtro: el último mes. */
const DIAS_POR_DEFECTO = 30;

const formatFecha = (fechaStr: string | null | undefined): string => {
  if (!fechaStr) return "—";
  const d = new Date(fechaStr.replace(" ", "T"));
  if (isNaN(d.getTime())) return fechaStr;
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const formatFechaCorta = (fechaStr: string | null | undefined): string => {
  if (!fechaStr) return "—";
  const limpia = fechaStr.trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(limpia)) return limpia.slice(0, 10);
  const d = new Date(limpia.replace(" ", "T"));
  if (isNaN(d.getTime())) return limpia;
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const formatPeso = (peso: number | null): string => {
  if (peso === null || peso === undefined) return "—";
  return peso.toLocaleString("es-PE", { maximumFractionDigits: 2 });
};

export const MuestreoPage = () => {
  // El muestreo no depende de la sucursal: el listado es global.
  useTitlePage("Muestreo", false);

  const { lotes, loading, confirmando, loadLotes, confirmarMuestreo } =
    useMuestreo();

  // Filtro de rango de fechas (por defecto, el último mes).
  const [fechaInicio, setFechaInicio] = useState<string | null>(
    defaultFechaInicio(DIAS_POR_DEFECTO),
  );
  const [fechaFin, setFechaFin] = useState<string | null>(defaultFechaFin());

  const [loteSeleccionado, setLoteSeleccionado] =
    useState<RES_LoteMuestreo | null>(null);

  const aplicarFiltros = useCallback(() => {
    void loadLotes({ fecha_inicio: fechaInicio, fecha_fin: fechaFin });
  }, [fechaInicio, fechaFin, loadLotes]);

  // Recarga el listado cuando cambia el rango de fechas.
  useEffect(() => {
    aplicarFiltros();
  }, [aplicarFiltros]);

  const limpiarFiltros = useCallback(() => {
    setFechaInicio(defaultFechaInicio(DIAS_POR_DEFECTO));
    setFechaFin(defaultFechaFin());
  }, []);

  const estaTotalmenteMuestreado = (r: RES_LoteMuestreo) =>
    r.muestreo_confirmado && (r.particiones_pendientes ?? 0) === 0;

  const handleConfirmar = async (dto: DTO_ConfirmarMuestreo) => {
    if (!loteSeleccionado) return;
    const ok = await confirmarMuestreo(loteSeleccionado.id, dto);
    if (ok) {
      setLoteSeleccionado(null);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Barra de filtros: rango de fechas a la izquierda, acciones a la derecha */}
      <div className="flex flex-col xl:flex-row gap-4 items-end justify-between w-full">
        <div className="w-full sm:w-auto">
          <DateRangeFilter
            fechaInicio={fechaInicio}
            fechaFin={fechaFin}
            onFechaInicioChange={setFechaInicio}
            onFechaFinChange={setFechaFin}
            defaultDaysBack={DIAS_POR_DEFECTO}
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <LimpiarFiltrosButton
            onClick={limpiarFiltros}
            label="Limpiar todos los filtros"
          />

          <RefreshButton
            onClick={aplicarFiltros}
            loading={loading}
            label="Recargar lotes"
          />
        </div>
      </div>

      {/* Listado */}
      <div>
        <DataTableEstandar
          idAccessor="id"
          records={lotes}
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
              width: 180,
              textAlign: "center",
              render: (r: RES_LoteMuestreo) =>
                !r.vehiculo_placa && !r.tiene_particion ? (
                  <Text size="xs" c="dimmed">
                    —
                  </Text>
                ) : (
                  <Stack gap={4} align="center">
                    {r.vehiculo_placa && (
                      <Badge size="md" fz="xs">
                        {r.vehiculo_placa}
                      </Badge>
                    )}
                    {r.tiene_particion && (
                      <Text
                      mt={2}
                        size="11px"
                        c={
                          r.particionado_desde_balanza
                            ? estaTotalmenteMuestreado(r)
                              ? "teal"
                              : "orange"
                            : "grape"
                        }
                        fw={700}
                      >
                        {r.particionado_desde_balanza
                          ? "PARTICIONADO"
                          : "PARTICION DOCUMENTARIA"}
                      </Text>
                    )}
                  </Stack>
                ),
            },
            {
              accessor: "proveedor_razon_social",
              title: "Emisor",
              width: 250,

              render: (r: RES_LoteMuestreo) => (
                <Text size="sm">{r.proveedor_razon_social ?? "—"}</Text>
              ),
            },
            {
              accessor: "punto_origen_direccion",
              title: "Punto de Origen",
              width: 200,

              render: (r: RES_LoteMuestreo) => (
                <Text size="sm">{r.punto_origen_direccion ?? "—"}</Text>
              ),
            },
            {
              accessor: "correlativo",
              title: "Carga",
              width: 120,
              textAlign: "center",
              render: (r: RES_LoteMuestreo) => (
                <Text size="sm" fw={800} c={"white"}>
                  {r.correlativo}
                </Text>
              ),
            },
            {
              accessor: "tipo_producto",
              title: "Características",
              width: 150,
              render: (r: RES_LoteMuestreo) => (
                <Stack gap={4}>
                  {r.tipo_producto ? (
                    <Badge size="sm" radius="sm" variant="light" color="indigo">
                      {r.tipo_producto}
                    </Badge>
                  ) : (
                    <Text size="sm" c="dimmed">
                      —
                    </Text>
                  )}
                  {r.tipo_mineral ? (
                    <Badge size="sm" radius="sm" variant="light" color="cyan">
                      {r.tipo_mineral}
                    </Badge>
                  ) : (
                    <Text size="sm" c="dimmed">
                      —
                    </Text>
                  )}
                </Stack>
              ),
            },
            {
              accessor: "peso_neto",
              title: "Peso Neto (Kg)",
              width: 150,
              textAlign: "center",
              render: (r: RES_LoteMuestreo) => (
                <Text size="sm" fw={700} className="text-white font-mono">
                  {formatPeso(r.peso_neto)}
                </Text>
              ),
            },
            {
              accessor: "particiones",
              title: "Particiones",
              width: 150,
              textAlign: "center",
              render: (r: RES_LoteMuestreo) =>
                r.total_particiones > 0 ? (
                  <Stack gap={7} align="center">
                    {r.particiones.map((p) => (
                      <Badge
                        key={p.id}
                        size="md"
                        variant="light"
                        radius="sm"
                        color={p.muestreo_confirmado ? "teal" : "yellow"}
                        className="font-bold"
                      >
                        {`${p.correlativo}`}
                      </Badge>
                    ))}
                  </Stack>
                ) : (
                  <Text size="sm" className="text-white">
                    —
                  </Text>
                ),
            },

            {
              accessor: "created_at",
              title: "Fechas",
              width: 200,

              render: (r: RES_LoteMuestreo) => (
                <Stack gap={4}>
                  <Text size="sm" className="text-zinc-300">
                    Ingreso: {formatFecha(r.created_at)}
                  </Text>
                  <Text size="sm" className="text-zinc-300">
                    Muestreo: {formatFechaCorta(r.fecha_muestreo)}
                  </Text>
                </Stack>
              ),
            },

            {
              accessor: "estado",
              title: "Estado",
              width: 170,
              textAlign: "center",
              render: (r: RES_LoteMuestreo) =>
                estaTotalmenteMuestreado(r) ? (
                  <Badge size="sm" radius="sm" variant="light" color="teal">
                    Muestreado
                  </Badge>
                ) : (
                  <Badge size="sm" radius="sm" variant="light" color="orange">
                    Pendiente de muestreo
                  </Badge>
                ),
            },
            {
              accessor: "acciones",
              title: "Acción",
              width: 140,
              textAlign: "center",
              render: (r: RES_LoteMuestreo) => (
                <Button
                  size="xs"
                  radius="sm"
                  color="teal"
                  variant={estaTotalmenteMuestreado(r) ? "light" : "filled"}
                  disabled={estaTotalmenteMuestreado(r)}
                  leftSection={<IconCheck size={14} />}
                  onClick={() => setLoteSeleccionado(r)}
                >
                  {estaTotalmenteMuestreado(r) ? "Confirmado" : "Confirmar"}
                </Button>
              ),
            },
          ]}
        />
      </div>

      <ModalConfirmarMuestreo
        lote={loteSeleccionado}
        opened={!!loteSeleccionado}
        submitting={confirmando}
        onCancel={() => setLoteSeleccionado(null)}
        onConfirm={handleConfirmar}
      />
    </div>
  );
};
