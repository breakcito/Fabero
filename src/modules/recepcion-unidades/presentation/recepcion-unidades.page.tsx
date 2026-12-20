import { Stack } from "@mantine/core";
import { useTitlePage } from "../../../hooks/useTitlePage";
import { useRecepciones } from "../hooks/useRecepciones";
import { Filtros } from "./components/filtros";
import { TablaRecepciones } from "./components/tabla-recepciones";
import { ConfirmarProgramacionModal } from "./components/confirmar-programacion-modal";
import { ModalEditarObservacion, type CampoObservacion } from "./components/modal-editar-observacion";
import { ModalEditarGuias } from "./components/modal-editar-guias";
import { ModalEditarGuiasSalida } from "./components/modal-editar-guias-salida";
import { ModalEditarFechas } from "./components/modal-editar-fechas";
import { ModalGestionarEvidencias } from "./components/modal-gestionar-evidencias";
import { ModalEditarCampoUnidad, type GrupoEdicion } from "./components/modal-editar-campo-unidad";
import { ModalVerHistorial } from "./components/modal-ver-historial";
import { Boton } from "../../../presentation/utils/ui-tsx";
import { useState } from "react";
import { IconFilter, IconPlus, IconRefresh, IconChevronUp, IconChevronDown } from "@tabler/icons-react";
import {
  defaultFechaInicio,
  defaultFechaFin,
} from "../../../presentation/utils/filtro-rango-fechas";
import type { RecepcionUnidadResponse } from "../service/recepcion-unidades.responses";

export const RecepcionUnidadesPage = () => {
  useTitlePage("Recepción de Unidades", true);

  const {
    recepciones,
    loading,
    filters,
    handleFilterChange,
    empresas,
    fetchEmpresas,
    insertRecepcion,
    updateRecepcion,
    clearFilters,
    clearTextFilterAndSearch,
    fetchRecepciones,
  } = useRecepciones();

  const [openRegistro, setOpenRegistro] = useState(false);
  const [filtrosAbiertos, setFiltrosAbiertos] = useState(false);

  const [programacionAConfirmar, setProgramacionAConfirmar] =
    useState<RecepcionUnidadResponse | null>(null);
  const [recepcionAEditar, setRecepcionAEditar] = useState<{
    recepcion: RecepcionUnidadResponse;
    campo: CampoObservacion;
  } | null>(null);
  const [recepcionAEvidencias, setRecepcionAEvidencias] =
    useState<RecepcionUnidadResponse | null>(null);
  const [recepcionAVerHistorial, setRecepcionAVerHistorial] =
    useState<RecepcionUnidadResponse | null>(null);
  const [recepcionAGuias, setRecepcionAGuias] =
    useState<RecepcionUnidadResponse | null>(null);
  const [recepcionAGuiasSalida, setRecepcionAGuiasSalida] =
    useState<RecepcionUnidadResponse | null>(null);

  /** Edición de la fecha y hora de ingreso o de salida. */
  const [recepcionAFecha, setRecepcionAFecha] = useState<{
    recepcion: RecepcionUnidadResponse;
    campo: "fecha_hora_ingreso" | "fecha_hora_salida";
  } | null>(null);

  // Edición por columna (vehículo / transportista / conductor / proveedor).
  const [campoAEditar, setCampoAEditar] = useState<{
    recepcion: RecepcionUnidadResponse;
    grupo: GrupoEdicion;
  } | null>(null);

  const hasActiveFilters =
    filters.fecha_inicio !== defaultFechaInicio() ||
    filters.fecha_fin !== defaultFechaFin() ||
    !!filters.placa ||
    filters.id_empresa_transporte !== undefined;

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Barra de acciones: filtros, recarga y nueva recepción */}
      <div className="flex flex-wrap items-center gap-2">
        <Boton
          variante={filtrosAbiertos || hasActiveFilters ? "primario" : "secundario"}
          onClick={() => {
            const siguiente = !filtrosAbiertos;
            setFiltrosAbiertos(siguiente);
            if (siguiente) void fetchEmpresas();
          }}
          className="h-11 border-zinc-700 bg-zinc-800/80 px-4 text-zinc-100 hover:bg-zinc-700/80"
        >
          <IconFilter size={18} />
          Aplicar filtros
          {/* El chevron indica que el panel se despliega u oculta. */}
          {filtrosAbiertos ? (
            <IconChevronUp size={18} className="text-indigo-200" />
          ) : (
            <IconChevronDown size={18} className="text-zinc-400" />
          )}
        </Boton>

        {hasActiveFilters ? (
          <Boton
            variante="fantasma"
            onClick={clearFilters}
            className="h-11 px-4 text-zinc-300 hover:bg-zinc-800 hover:text-white"
          >
            Quitar filtros
          </Boton>
        ) : null}

        <Boton
          variante="secundario"
          onClick={() => void fetchRecepciones()}
          cargando={loading}
          className="h-11 border-zinc-700 bg-zinc-800/80 px-4 text-zinc-100 hover:bg-zinc-700/80"
        >
          <IconRefresh size={18} />
          Recargar
        </Boton>

        <button
          type="button"
          onClick={() => setOpenRegistro(true)}
          className="ml-auto flex h-11 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 font-semibold text-white shadow-lg shadow-indigo-900/20 transition-colors hover:bg-indigo-700"
        >
          <IconPlus size={18} />
          <span className="truncate">Nueva Recepción</span>
        </button>
      </div>

      {filtrosAbiertos ? (
        <Filtros
          filters={filters}
          handleFilterChange={handleFilterChange}
          empresas={empresas}
          onClearTextFilter={clearTextFilterAndSearch}
        />
      ) : null}

      <Stack gap="md">
        <TablaRecepciones
          recepciones={recepciones}
          loading={loading}
          onUpdateRecepcion={updateRecepcion}
          onConfirmarProgramacion={(r) => setProgramacionAConfirmar(r)}
          onEditarObservacionEvidencias={(r, campo) =>
            setRecepcionAEditar({ recepcion: r, campo })
          }
          onGestionarEvidencias={(r) => setRecepcionAEvidencias(r)}
          onVerHistorial={(r) => setRecepcionAVerHistorial(r)}
          onEditarCampo={(r, grupo) => setCampoAEditar({ recepcion: r, grupo })}
          onEditarGuias={(r) => setRecepcionAGuias(r)}
          onEditarGuiasSalida={(r) => setRecepcionAGuiasSalida(r)}
          onEditarFecha={(r, campo) => setRecepcionAFecha({ recepcion: r, campo })}
        />
      </Stack>

      {openRegistro && (
        <ConfirmarProgramacionModal
          opened={openRegistro}
          programacion={null}
          onClose={() => setOpenRegistro(false)}
          onConfirmada={(nueva) => {
            insertRecepcion(nueva);
            setOpenRegistro(false);
          }}
        />
      )}

      {!!programacionAConfirmar && (
        <ConfirmarProgramacionModal
          opened={!!programacionAConfirmar}
          programacion={programacionAConfirmar}
          onClose={() => {
            setProgramacionAConfirmar(null);
          }}
          onConfirmada={(actualizada) => {
            updateRecepcion(actualizada);
          }}
        />
      )}

      <ModalEditarObservacion
        opened={!!recepcionAEditar}
        recepcion={recepcionAEditar?.recepcion ?? null}
        campo={recepcionAEditar?.campo ?? "observacion"}
        onClose={() => setRecepcionAEditar(null)}
        onGuardada={(actualizada) => {
          updateRecepcion(actualizada);
        }}
      />

      <ModalGestionarEvidencias
        opened={!!recepcionAEvidencias}
        recepcion={recepcionAEvidencias}
        onClose={() => setRecepcionAEvidencias(null)}
        onGuardada={(actualizada) => {
          updateRecepcion(actualizada);
        }}
      />

      <ModalVerHistorial
        opened={!!recepcionAVerHistorial}
        recepcion={recepcionAVerHistorial}
        onClose={() => setRecepcionAVerHistorial(null)}
      />

      {!!campoAEditar && (
        <ModalEditarCampoUnidad
          opened={!!campoAEditar}
          recepcion={campoAEditar.recepcion}
          grupo={campoAEditar.grupo}
          onClose={() => setCampoAEditar(null)}
          onGuardada={(actualizada) => {
            updateRecepcion(actualizada);
          }}
        />
      )}

      {!!recepcionAGuias && (
        <ModalEditarGuias
          opened={!!recepcionAGuias}
          recepcion={recepcionAGuias}
          onClose={() => setRecepcionAGuias(null)}
          onGuardada={(actualizada) => {
            updateRecepcion(actualizada);
          }}
        />
      )}

      {!!recepcionAGuiasSalida && (
        <ModalEditarGuiasSalida
          opened={!!recepcionAGuiasSalida}
          recepcion={recepcionAGuiasSalida}
          onClose={() => setRecepcionAGuiasSalida(null)}
          onGuardada={(actualizada) => {
            updateRecepcion(actualizada);
          }}
        />
      )}

      <ModalEditarFechas
        opened={!!recepcionAFecha}
        recepcion={recepcionAFecha?.recepcion ?? null}
        campo={recepcionAFecha?.campo ?? "fecha_hora_ingreso"}
        onClose={() => setRecepcionAFecha(null)}
        onGuardada={(actualizada) => {
          updateRecepcion(actualizada);
        }}
      />
    </div>
  );
};

export default RecepcionUnidadesPage;
