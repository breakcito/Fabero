import { useState, useMemo, useEffect } from "react";
import { Button, TextInput, Loader, Center, Text } from "@mantine/core";
import { MagnifyingGlassIcon, PlusIcon } from "@heroicons/react/24/outline";
import { IconPrinter, IconX } from "@tabler/icons-react";

import { useTitlePage } from "../../../hooks/useTitlePage";
import { useCierreLeyes } from "../hooks/useCierreLeyes";
import { useReporteCierreLeyes } from "../hooks/useReporteCierreLeyes";
import { useReporteMuestrasExternas } from "../hooks/useReporteMuestrasExternas";
import { TablaCierreLeyes } from "./components/tabla-cierre-leyes";
import { TablaMuestrasExternas } from "./components/tabla-muestras-externas";
import { mostrarConfirmacion } from "../../../presentation/utils/modal-confirmacion";
import { ModalAgregarGrupo } from "./components/modal-agregar-grupo";
import { ModalAgregarMuestra } from "./components/modal-agregar-muestra";
import { ModalAgregarAnalisis } from "./components/modal-agregar-analisis";
import type { FiltrosLotesSugeridos } from "../service/cierre-leyes.service";
import type {
  LoteCierreResponse,
  GrupoAnalisisLoteResponse,
} from "../service/cierre-leyes.responses";
import { RefreshButton } from "../../../presentation/utils/refresh-button";
import { LimpiarFiltrosButton } from "../../../presentation/utils/limpiar-filtros-button";
import {
  DateRangeFilter,
  defaultFechaInicio,
  defaultFechaFin,
} from "../../../presentation/utils/filtro-rango-fechas";
import { useNotify } from "../../../hooks/useNotify";

const fieldInputClass =
  "bg-zinc-950 border-zinc-800 text-white placeholder:text-zinc-500 focus:border-zinc-300 focus:ring-1 focus:ring-zinc-300 transition-all h-8 text-xs rounded-lg";

const fieldLabelClass = "text-zinc-300 mb-1 font-medium text-xs";

export const CierreLeyesPage = () => {
  useTitlePage("Cierre de Leyes", false, true);

  const ctrl = useCierreLeyes();
  const { notifyWarning } = useNotify();

  const [modalGrupoAbierto, setModalGrupoAbierto] = useState(false);
  const [idLoteParaGrupo, setIdLoteParaGrupo] = useState<number | null>(null);

  const [modalMuestraAbierto, setModalMuestraAbierto] = useState(false);

  const [modalAnalisisAbierto, setModalAnalisisAbierto] = useState(false);
  const [grupoParaAnalisis, setGrupoParaAnalisis] = useState<{
    id: number;
    nombre: string;
    esMuestra?: boolean;
    maxEnsayoExistente?: number;
    leyHumedadHeredada?: number;
    leyRecuperacionHeredada?: number;
    leyHumedadEditable?: boolean;
    leyRecuperacionEditable?: boolean;
    bloqueadoOro?: boolean;
    bloqueadoPlata?: boolean;
  } | null>(null);

  const [fechaInicio, setFechaInicio] = useState<string | null>(
    defaultFechaInicio(),
  );
  const [fechaFin, setFechaFin] = useState<string | null>(defaultFechaFin());
  const [busqueda, setBusqueda] = useState("");

  /** Grupos marcados en la tabla para imprimir juntos. */
  const [gruposSeleccionados, setGruposSeleccionados] = useState<number[]>([]);

  /** Proveedor de la muestra externa que se está arrastrando actualmente. */
  const [muestraArrastrada, setMuestraArrastrada] = useState<{
    idProveedor: number | null;
    proveedorNombre: string | null;
  } | null>(null);

  const { printReporte } = useReporteCierreLeyes();
  const { printReporteMuestras } = useReporteMuestrasExternas();

  /** Groups seleccionados con su lote de origen. */
  const gruposSeleccionadosDetalle = useMemo(() => {
    const detalle: {
      lote: LoteCierreResponse;
      grupo: GrupoAnalisisLoteResponse;
    }[] = [];

    for (const lote of ctrl.lotes) {
      const grupos =
        lote.grupos_analisis && lote.grupos_analisis.length > 0
          ? lote.grupos_analisis
          : lote.grupo_analisis
            ? [lote.grupo_analisis]
            : [];

      for (const grupo of grupos) {
        if (gruposSeleccionados.includes(grupo.id)) {
          detalle.push({ lote, grupo });
        }
      }
    }

    return detalle;
  }, [ctrl.lotes, gruposSeleccionados]);

  const handleToggleSeleccionGrupo = (idGrupo: number) => {
    setGruposSeleccionados((prev) =>
      prev.includes(idGrupo)
        ? prev.filter((id) => id !== idGrupo)
        : [...prev, idGrupo],
    );
  };

  /**
   * Imprime varios grupos en un solo reporte. Solo se permite si todos
   * pertenecen al mismo proveedor: mezclar proveedores en un mismo reporte
   * daría leyes de cierre de lotes distintos.
   */
  const handleImprimirGruposSeleccionados = () => {
    if (gruposSeleccionadosDetalle.length === 0) {
      notifyWarning("Selecciona al menos un grupo para imprimir");
      return;
    }

    const proveedores = new Set(
      gruposSeleccionadosDetalle.map(
        ({ lote }) => lote.id_proveedor_minero ?? null,
      ),
    );

    if (proveedores.size > 1) {
      notifyWarning(
        `Solo se pueden imprimir juntos grupos del mismo proveedor.`,
      );
      return;
    }

    const lotesParaImprimir: LoteCierreResponse[] =
      gruposSeleccionadosDetalle.map(({ lote, grupo }) => ({
        ...lote,
        grupo_analisis: grupo,
      }));

    printReporte(lotesParaImprimir);
  };

  const filtrosActuales: FiltrosLotesSugeridos = useMemo(
    () => ({
      fechaInicio,
      fechaFin,
    }),
    [fechaInicio, fechaFin],
  );

  const { cargarLotes, cargarMuestras } = ctrl;

  useEffect(() => {
    void cargarLotes(filtrosActuales);
  }, [cargarLotes, filtrosActuales]);

  useEffect(() => {
    void cargarMuestras();
  }, [cargarMuestras]);

  const handleLimpiarFiltros = () => {
    setFechaInicio(defaultFechaInicio());
    setFechaFin(defaultFechaFin());
    setBusqueda("");
  };

  const filteredLotes = useMemo(() => {
    const q = busqueda.toLowerCase().trim();
    if (!q) return ctrl.lotes;
    return ctrl.lotes.filter((l) => l.correlativo.toLowerCase().includes(q));
  }, [ctrl.lotes, busqueda]);

  const obtenerMaxEnsayoGrupo = (idGrupo: number): number => {
    for (const lote of ctrl.lotes) {
      const grupos =
        lote.grupos_analisis && lote.grupos_analisis.length > 0
          ? lote.grupos_analisis
          : lote.grupo_analisis
            ? [lote.grupo_analisis]
            : [];
      const encontrado = grupos.find((g) => g.id === idGrupo);
      if (encontrado && encontrado.analisis.length > 0) {
        return encontrado.analisis.reduce(
          (max, a) => Math.max(max, a.numero_ensayo),
          0,
        );
      }
    }
    return 0;
  };

  const obtenerMaxEnsayoMuestra = (idMuestra: number): number => {
    const encontrada = ctrl.muestras.find(
      (m) => m.id === idMuestra || m.id_muestra_externa === idMuestra,
    );
    if (encontrada && encontrada.analisis.length > 0) {
      return encontrada.analisis.reduce(
        (max, a) => Math.max(max, a.numero_ensayo),
        0,
      );
    }
    return 0;
  };

  return (
    <div className="animate-fade-in space-y-6 pb-12">
      {/* Barra de Filtros y Acciones */}
      <div className="flex flex-col lg:flex-row gap-3 lg:items-end justify-between">
        <div className="flex items-end gap-2.5 flex-wrap flex-1">
          <div className="w-80 min-w-72">
            <DateRangeFilter
              fechaInicio={fechaInicio}
              fechaFin={fechaFin}
              onFechaInicioChange={setFechaInicio}
              onFechaFinChange={setFechaFin}
            />
          </div>

          <div className="w-48 min-w-40">
            <TextInput
              label="Buscar"
              placeholder="Código de lote (ej: FB-001)..."
              leftSection={
                <MagnifyingGlassIcon className="w-4 h-4 text-zinc-400" />
              }
              value={busqueda}
              onChange={(e) => setBusqueda(e.currentTarget.value)}
              radius="lg"
              size="xs"
              classNames={{
                input: fieldInputClass,
                label: fieldLabelClass,
              }}
            />
          </div>

          <div className="flex items-center gap-1.5 pb-0.5">
            <LimpiarFiltrosButton onClick={handleLimpiarFiltros} />
            <RefreshButton
              onClick={() => {
                void cargarLotes(filtrosActuales);
                void cargarMuestras();
              }}
              loading={ctrl.loading || ctrl.loadingMuestras}
              label="Recargar"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 pb-0.5 self-end lg:self-end">
          {gruposSeleccionados.length > 0 && (
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-indigo-700/60 bg-indigo-950/50 shadow-lg shadow-indigo-950/40 animate-fade-in">
              <span className="text-[11px] font-semibold text-indigo-100 whitespace-nowrap">
                {gruposSeleccionados.length}{" "}
                {gruposSeleccionados.length === 1 ? "grupo" : "grupos"}
              </span>
              <Button
                size="compact-xs"
                radius="lg"
                variant="light"
                color="cyan"
                leftSection={<IconPrinter size={13} />}
                onClick={handleImprimirGruposSeleccionados}
              >
                Imprimir seleccionados ({gruposSeleccionados.length})
              </Button>
              <button
                type="button"
                onClick={() => setGruposSeleccionados([])}
                className="p-1 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/60 transition-all cursor-pointer"
                title="Limpiar selección"
              >
                <IconX size={13} />
              </button>
            </div>
          )}

          <Button
            leftSection={<PlusIcon className="w-4 h-4" />}
            onClick={() => {
              setIdLoteParaGrupo(null);
              setModalGrupoAbierto(true);
            }}
            radius="lg"
            size="xs"
            className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-900/20 font-semibold"
          >
            Agregar Grupo
          </Button>

          <Button
            leftSection={<PlusIcon className="w-4 h-4" />}
            onClick={() => setModalMuestraAbierto(true)}
            variant="light"
            color="cyan"
            radius="lg"
            size="xs"
            className="font-semibold"
          >
            Agregar Muestra
          </Button>
        </div>
      </div>

      {/* Tabla Principal de Lotes */}
      {ctrl.loading && ctrl.lotes.length === 0 ? (
        <Center className="py-20">
          <div className="flex flex-col items-center gap-3">
            <Loader color="indigo" size="md" />
            <Text size="sm" className="text-zinc-500">
              Cargando datos de leyes...
            </Text>
          </div>
        </Center>
      ) : filteredLotes.length === 0 && ctrl.muestras.length === 0 ? (
        <Center className="py-16">
          <div className="flex flex-col items-center gap-2 text-center">
            <Text size="sm" fw={600} className="text-zinc-400">
              No hay lotes con los filtros seleccionados.
            </Text>
            <Text size="xs" className="text-zinc-600">
              Usa los botones superiores para "Agregar Grupo" o "Agregar
              Muestra".
            </Text>
          </div>
        </Center>
      ) : (
        <div className="space-y-4">
          <div className="space-y-2">
            <Text
              fz="xs"
              fw={700}
              c="zinc.4"
              tt="uppercase"
              className="tracking-wider"
            >
              Lotes de Mineral ({filteredLotes.length})
            </Text>
            <TablaCierreLeyes
              lotes={filteredLotes}
              onGuardarValoresAnalisis={ctrl.guardarValoresAnalisis}
              onGuardarLeyesCierreGrupo={ctrl.guardarLeyesCierreGrupo}
              onEliminarAnalisis={ctrl.eliminarAnalisis}
              eliminandoAnalisis={ctrl.eliminandoAnalisis}
              onAbrirModalCrearGrupo={(idLote) => {
                setIdLoteParaGrupo(idLote);
                setModalGrupoAbierto(true);
              }}
              onAbrirModalAgregarAnalisis={(idGrupo, nombre, reglas) => {
                setGrupoParaAnalisis({
                  id: idGrupo,
                  nombre,
                  esMuestra: false,
                  maxEnsayoExistente: obtenerMaxEnsayoGrupo(idGrupo),
                  ...reglas,
                });
                setModalAnalisisAbierto(true);
              }}
              onSubirDocumentos={ctrl.subirDocumentos}
              muestrasAsociadasPorGrupo={ctrl.muestrasAsociadasPorGrupo}
              onCargarMuestrasAsociadas={ctrl.cargarMuestrasAsociadas}
              onConfirmarLote={ctrl.confirmarLote}
              confirmandoLote={ctrl.confirmandoLote}
              onActualizarFechaMuestreo={ctrl.actualizarFechaMuestreo}
              actualizandoFechaMuestreo={ctrl.actualizandoFechaMuestreo}
              onAsociarMuestrasMultiples={ctrl.asociarMuestrasMultiplesAGrupo}
              onAsociarAGrupo={ctrl.asociarMuestraAGrupo}
              gruposSeleccionados={gruposSeleccionados}
              onToggleSeleccionGrupo={handleToggleSeleccionGrupo}
              muestraArrastrada={muestraArrastrada}
              onFinalizarArrastreMuestra={() => setMuestraArrastrada(null)}
            />
          </div>

          {ctrl.muestras.length > 0 && (
            <div className="space-y-2">
              <Text
                fz="xs"
                fw={700}
                c="cyan.4"
                tt="uppercase"
                className="tracking-wider"
              >
                Análisis de Muestras ({ctrl.muestras.length})
              </Text>
              <TablaMuestrasExternas
                muestras={ctrl.muestras}
                lotesDisponibles={ctrl.lotes}
                onGuardarValoresAnalisis={ctrl.guardarValoresAnalisis}
                onAbrirModalAgregarAnalisis={(idMuestra, nombre, reglas) => {
                  setGrupoParaAnalisis({
                    id: idMuestra,
                    nombre,
                    esMuestra: true,
                    maxEnsayoExistente: obtenerMaxEnsayoMuestra(idMuestra),
                    ...reglas,
                  });
                  setModalAnalisisAbierto(true);
                }}
                onEliminarAnalisis={ctrl.eliminarAnalisis}
                eliminandoAnalisis={ctrl.eliminandoAnalisis}
                onEliminarMuestra={(m) => {
                  const nombre = m.correlativo || m.codigo_cliente || m.nombre;
                  const cantidad = (m.analisis ?? []).length;
                  mostrarConfirmacion({
                    title: "Eliminar muestra externa",
                    tipo: "peligro",
                    confirmLabel: "Eliminar",
                    message: (
                      <>
                        Se eliminará físicamente la muestra{" "}
                        <strong className="text-white">{nombre}</strong>
                        {cantidad > 0 && (
                          <>
                            {" "}
                            y sus {cantidad} ensayo
                            {cantidad === 1 ? "" : "s"} (incluidos sus archivos
                            de evidencia)
                          </>
                        )}
                        . Esta acción no se puede deshacer.
                      </>
                    ),
                    onConfirm: async () => {
                      await ctrl.eliminarMuestraExterna(m.id_muestra_externa);
                    },
                  });
                }}
                eliminandoMuestraExterna={ctrl.eliminandoMuestraExterna}
                onAsociarAGrupo={ctrl.asociarMuestraAGrupo}
                onAsociarMuestrasMultiples={ctrl.asociarMuestrasMultiplesAGrupo}
                onSubirDocumentos={ctrl.subirDocumentos}
                isAsociando={(id) => Boolean(ctrl.asociandoMuestra[id])}
                onImprimirMuestra={(m) => printReporteMuestras([m])}
                onImprimirMuestras={(ms) => printReporteMuestras(ms)}
                onIniciarArrastreMuestra={setMuestraArrastrada}
                onFinalizarArrastreMuestra={() => setMuestraArrastrada(null)}
              />
            </div>
          )}
        </div>
      )}

      {/* Modales */}
      {modalGrupoAbierto && (
        <ModalAgregarGrupo
          opened={modalGrupoAbierto}
          onClose={() => setModalGrupoAbierto(false)}
          idLoteInicial={idLoteParaGrupo}
          ctrl={ctrl}
        />
      )}

      {modalMuestraAbierto && (
        <ModalAgregarMuestra
          opened={modalMuestraAbierto}
          onClose={() => setModalMuestraAbierto(false)}
          ctrl={ctrl}
        />
      )}

      {grupoParaAnalisis && (
        <ModalAgregarAnalisis
          opened={modalAnalisisAbierto}
          onClose={() => {
            setModalAnalisisAbierto(false);
            setGrupoParaAnalisis(null);
          }}
          idGrupo={grupoParaAnalisis.id}
          nombreGrupo={grupoParaAnalisis.nombre}
          esMuestra={grupoParaAnalisis.esMuestra}
          maxEnsayoExistente={grupoParaAnalisis.maxEnsayoExistente}
          leyHumedadHeredada={grupoParaAnalisis.leyHumedadHeredada}
          leyRecuperacionHeredada={grupoParaAnalisis.leyRecuperacionHeredada}
          leyHumedadEditable={grupoParaAnalisis.leyHumedadEditable}
          leyRecuperacionEditable={grupoParaAnalisis.leyRecuperacionEditable}
          bloqueadoOro={grupoParaAnalisis.bloqueadoOro}
          bloqueadoPlata={grupoParaAnalisis.bloqueadoPlata}
          ctrl={ctrl}
        />
      )}
    </div>
  );
};
