import { Button, Stack } from "@mantine/core";
import { IconCalendarPlus } from "@tabler/icons-react";
import { useState } from "react";
import { useTitlePage } from "../../../hooks/useTitlePage";
import { useNotify } from "../../../hooks/useNotify";
import { useProgramaciones } from "../hooks/useProgramaciones";
import { ProgramarRecepcionService } from "../service/programar-recepcion.service";
import type {
  GuiaProgramacionItem,
  ProgramacionDetail,
  ProgramacionListItem,
} from "../service/programar-recepcion.responses";
import { FiltrosProgramaciones } from "./components/filtros-programaciones";
import { TablaProgramaciones } from "./components/tabla-programaciones";
import { ProgramarRecepcionModal } from "./components/programar-modal";
import { useTicketIngresoVehiculo } from "../../../hooks/useTicketIngresoVehiculo";
import { ModalSeleccionTicketIngreso } from "../../../presentation/utils/modal-seleccion-ticket-ingreso";
import type { RES_TicketIngresoDisponible } from "../../../service/responses/ticket-ingreso-vehiculo";
import { RefreshButton } from "../../../presentation/utils/refresh-button";
import { LimpiarFiltrosButton } from "../../../presentation/utils/limpiar-filtros-button";
import {
  defaultFechaInicio,
  defaultFechaFin,
} from "../../../presentation/utils/filtro-rango-fechas";

const toListItem = (nueva: ProgramacionDetail): ProgramacionListItem => ({
  id: nueva.id,
  id_empleado_autoriza: nueva.id_empleado_autoriza,
  empleado_autoriza_nombre: nueva.empleado_autoriza_nombre,
  id_empresa_transporte: nueva.id_empresa_transporte,
  empresa_transporte_razon_social: nueva.empresa_transporte_razon_social,
  id_vehiculo: nueva.id_vehiculo,
  vehiculo_placa: nueva.vehiculo_placa,
  id_tipo_vehiculo: nueva.id_tipo_vehiculo,
  tipo_vehiculo_nombre: nueva.tipo_vehiculo_nombre,
  id_conductor: nueva.id_conductor,
  conductor_nombre_completo: nueva.conductor_nombre_completo,
  conductor_numero_licencia: nueva.conductor_numero_licencia ?? null,
  tipo_ingreso: nueva.tipo_ingreso,
  id_despacho: nueva.id_despacho ?? null,
  despacho_correlativo: nueva.despacho_correlativo ?? null,
  despacho_cliente_id: nueva.despacho_cliente_id ?? null,
  despacho_cliente_razon_social: nueva.despacho_cliente_razon_social ?? null,
  estado_despacho: nueva.estado_despacho ?? null,
  fecha_llegada_cliente: nueva.fecha_llegada_cliente ?? null,
  fecha_hora_salida: nueva.fecha_hora_salida ?? null,
  guias: nueva.guias ?? [],
  guias_salida: (nueva.guias_salida ?? []) as unknown as GuiaProgramacionItem[],
  proveedores: nueva.proveedores ?? [],
  clientes: nueva.clientes ?? [],
  fecha_estimada_llegada: nueva.fecha_estimada_llegada,
  observacion: nueva.observacion,
  es_programacion: nueva.es_programacion,
  id_empleado_recepcion: nueva.id_empleado_recepcion,
  fecha_hora_ingreso: nueva.fecha_hora_ingreso,
  estado: nueva.estado,
  id_ticket_recepcion_unidades: nueva.id_ticket_recepcion_unidades ?? null,
  ticket_correlativo: nueva.ticket_correlativo ?? null,
  ticket_numero_correlativo: nueva.ticket_numero_correlativo ?? null,
  created_at: null,
});

export const ProgramarRecepcionPage = () => {
  useTitlePage("Programar Ingreso", true);

  const {
    programaciones,
    loading,
    searchQuery,
    setSearchQuery,
    estadoConfirmacion,
    setEstadoConfirmacion,
    fechaInicio,
    setFechaInicio,
    fechaFin,
    setFechaFin,
    resetFilters,
    insertProgramacion,
    fetchProgramaciones,
  } = useProgramaciones();

  const { notifyError } = useNotify();

  const [openProgramar, setOpenProgramar] = useState(false);
  const [programacionAEditar, setProgramacionAEditar] =
    useState<ProgramacionDetail | null>(null);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [viendoTicketId, setViendoTicketId] = useState<number | null>(null);
  const [modalSeleccionTicketOpen, setModalSeleccionTicketOpen] =
    useState(false);
  const [ticketsDisponibles, setTicketsDisponibles] = useState<
    RES_TicketIngresoDisponible[]
  >([]);
  const [programacionTicket, setProgramacionTicket] =
    useState<ProgramacionListItem | null>(null);
  const [idProveedorImprimiendo, setIdProveedorImprimiendo] = useState<
    number | null
  >(null);

  const { printTicketIngreso, imprimirTicketPorProveedor } =
    useTicketIngresoVehiculo();

  const defaultInicio = defaultFechaInicio();
  const defaultFin = defaultFechaFin();
  const hasActiveFilters =
    fechaInicio !== defaultInicio ||
    fechaFin !== defaultFin ||
    estadoConfirmacion !== "todos" ||
    !!searchQuery;

  const cerrarModalProgramacion = () => {
    setOpenProgramar(false);
    setProgramacionAEditar(null);
  };

  const abrirNuevaProgramacion = () => {
    setProgramacionAEditar(null);
    setOpenProgramar(true);
  };

  const abrirEdicion = async (programacion: ProgramacionListItem) => {
    setEditandoId(programacion.id);
    try {
      const detalle = await ProgramarRecepcionService.getProgramacion(
        programacion.id,
      );
      setProgramacionAEditar(detalle);
      setOpenProgramar(true);
    } catch (e) {
      console.error(e);
      const axiosLike = e as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      const backendMsg = axiosLike?.response?.data?.message;
      const fallback =
        e instanceof Error && e.message
          ? e.message
          : "No se pudo cargar la programación para editar";
      notifyError(backendMsg || fallback);
    } finally {
      setEditandoId(null);
    }
  };

  const abrirTicket = async (programacion: ProgramacionListItem) => {
    setViendoTicketId(programacion.id);
    try {
      await imprimirTicketPorProveedor(programacion.id, (tickets) => {
        setProgramacionTicket(programacion);
        setTicketsDisponibles(tickets);
        setModalSeleccionTicketOpen(true);
      });
    } finally {
      setViendoTicketId(null);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex flex-row items-center gap-4  w-full">
        <div className="flex-1">
          <FiltrosProgramaciones
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            estadoConfirmacion={estadoConfirmacion}
            setEstadoConfirmacion={setEstadoConfirmacion}
            fechaInicio={fechaInicio}
            setFechaInicio={setFechaInicio}
            fechaFin={fechaFin}
            setFechaFin={setFechaFin}
          />
          {hasActiveFilters && <LimpiarFiltrosButton onClick={resetFilters} />}
        </div>

        <div className="flex items-center gap-3 mt-5">
          <RefreshButton
            onClick={fetchProgramaciones}
            loading={loading}
            label="Recargar programaciones"
          />

          <Button
            radius="lg"
            size="xs"
            leftSection={<IconCalendarPlus size={16} />}
            onClick={abrirNuevaProgramacion}
          >
            Nueva Programación
          </Button>
        </div>
      </div>

      <Stack gap="md">
        <TablaProgramaciones
          programaciones={programaciones}
          loading={loading}
          onEditar={abrirEdicion}
          onVerTicket={abrirTicket}
          editandoId={editandoId}
          viendoTicketId={viendoTicketId}
        />
      </Stack>

      <ProgramarRecepcionModal
        opened={openProgramar}
        onClose={cerrarModalProgramacion}
        programacion={programacionAEditar}
        onSuccess={(nueva) => {
          insertProgramacion(toListItem(nueva));
        }}
      />

      <ModalSeleccionTicketIngreso
        opened={modalSeleccionTicketOpen}
        tickets={ticketsDisponibles}
        idImprimiendo={idProveedorImprimiendo}
        onClose={() => setModalSeleccionTicketOpen(false)}
        onSelect={(ticket) => {
          if (programacionTicket) {
            setIdProveedorImprimiendo(ticket.id_proveedor);
            void printTicketIngreso(
              programacionTicket.id,
              ticket.id_guia_primer_tramo,
              ticket.id_proveedor,
            ).finally(() => setIdProveedorImprimiendo(null));
            setModalSeleccionTicketOpen(false);
          }
        }}
      />
    </div>
  );
};

export default ProgramarRecepcionPage;
