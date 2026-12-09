import { useState } from "react";
import {
  Button,
  TextInput,
  Badge,
  Skeleton,
  Text,
  ActionIcon,
  Tooltip,
} from "@mantine/core";
import {
  MagnifyingGlassIcon,
  PlusIcon,
  Bars2Icon,
  PencilSquareIcon,
  ArrowsRightLeftIcon,
  RectangleGroupIcon,
} from "@heroicons/react/24/outline";
import { useDisclosure } from "@mantine/hooks";
import { useTitlePage } from "../../../hooks/useTitlePage";
import { ModalEstandar } from "../../../presentation/utils/modal-estandar";
import { RefreshButton } from "../../../presentation/utils/refresh-button";
import { EstadoBase } from "../../../shared/enums/_generic/estado-base";

import { useOrganigrama } from "../hooks/useOrganigrama";
import { useRegistroArea } from "../hooks/useRegistroArea";
import { useRegistroCargo } from "../hooks/useRegistroCargo";

import { RegistroArea } from "./registro-area";
import { RegistroCargo } from "./registro-cargo";

import type { RES_Area, RES_Cargo } from "../service/organigrama.responses";

export const OrganigramaPage = () => {
  useTitlePage("Organigrama");

  const {
    loading,
    movingCargoId,
    busquedaAreas,
    setBusquedaAreas,
    areas,
    areasFiltradas,
    recargar,
    onAreaGuardado,
    onCargoGuardado,
    handleMoverCargo,
    handleCambiarEstadoCargo,
  } = useOrganigrama();

  // Estado de drag & drop y loading por fila
  const [draggingCargoId, setDraggingCargoId] = useState<number | null>(null);
  const [draggingOverAreaId, setDraggingOverAreaId] = useState<number | null>(
    null,
  );
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  // Modales
  const [openedArea, { open: openArea, close: closeArea }] =
    useDisclosure(false);
  const [openedCargo, { open: openCargo, close: closeCargo }] =
    useDisclosure(false);

  const [areaDestinoId, setAreaDestinoId] = useState<number | undefined>(
    undefined,
  );

  const regArea = useRegistroArea(onAreaGuardado, closeArea);
  const regCargo = useRegistroCargo(onCargoGuardado, closeCargo, areaDestinoId);

  const handleNuevaArea = () => {
    regArea.cancelarEdicion();
    openArea();
  };

  const handleEditarArea = (area: RES_Area) => {
    regArea.iniciarEdicion(area);
    openArea();
  };

  const handleCerrarArea = () => {
    regArea.cancelarEdicion();
    closeArea();
  };

  const handleNuevoCargo = (area: RES_Area) => {
    setAreaDestinoId(area.id_area);
    regCargo.cancelarEdicion();
    regCargo.setIdArea(area.id_area.toString());
    openCargo();
  };

  const handleEditarCargo = (cargo: RES_Cargo) => {
    setAreaDestinoId(cargo.id_area);
    regCargo.iniciarEdicion(cargo);
    openCargo();
  };

  const handleCerrarCargo = () => {
    regCargo.cancelarEdicion();
    closeCargo();
  };

  const onDragStart = (id_cargo: number) => {
    setDraggingCargoId(id_cargo);
  };

  const onDragEnd = () => {
    setDraggingCargoId(null);
    setDraggingOverAreaId(null);
  };

  const onDrop = async (id_area_destino: number) => {
    if (draggingCargoId === null) return;
    const id_cargo = draggingCargoId;
    setDraggingCargoId(null);
    setDraggingOverAreaId(null);
    await handleMoverCargo(id_cargo, id_area_destino);
  };

  const handleToggle = async (id_cargo: number) => {
    setUpdatingId(id_cargo);
    await handleCambiarEstadoCargo(id_cargo);
    setUpdatingId(null);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-end justify-between">
        <TextInput
          label="Buscar Área o Cargo"
          placeholder="Buscar área o cargo por nombre..."
          leftSection={
            <MagnifyingGlassIcon className="w-4 h-4 text-zinc-400" />
          }
          value={busquedaAreas}
          onChange={(e) => setBusquedaAreas(e.target.value)}
          className="flex-1 min-w-64"
          radius="lg"
          size="sm"
          classNames={{
            label: "text-zinc-400 text-xs font-semibold mb-1 ml-1",
            input:
              "bg-zinc-900/50 border-zinc-800 focus:border-zinc-300 focus:ring-1 focus:ring-zinc-300 text-white placeholder:text-zinc-500 transition-all",
          }}
        />
        <div className="flex gap-2 items-center shrink-0">
          <RefreshButton onClick={recargar} loading={loading} />
          <Button
            leftSection={<PlusIcon className="w-5 h-5" />}
            onClick={handleNuevaArea}
            radius="lg"
            size="sm"
            className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-900/20 shrink-0 px-6 font-semibold"
          >
            Nueva Área
          </Button>
        </div>
      </div>

      {/* Grid de Áreas */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} height={240} radius="xl" />
          ))}
        </div>
      ) : areasFiltradas.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 bg-zinc-900/20 rounded-2xl border border-dashed border-zinc-800">
          <Bars2Icon className="w-10 h-10 text-zinc-700 mb-3" />
          <p className="text-zinc-500 text-sm font-medium">
            No se encontraron áreas registradas
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {areasFiltradas.map((area) => {
            const isActive = area.estado === EstadoBase.Activo;
            const isOver = draggingOverAreaId === area.id_area;
            const cargosArea = area.cargos ?? [];

            return (
              <div
                key={area.id_area}
                className={`group relative flex flex-col bg-zinc-900/30 border rounded-2xl p-4 gap-3 transition-all duration-200 min-h-[200px] ${
                  isOver
                    ? "border-indigo-500/60 bg-indigo-500/5 shadow-lg shadow-indigo-500/10"
                    : "border-zinc-800/60 hover:border-zinc-700/80 hover:bg-zinc-900/50"
                }`}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (draggingOverAreaId !== area.id_area) {
                    setDraggingOverAreaId(area.id_area);
                  }
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                    setDraggingOverAreaId(null);
                  }
                }}
                onDrop={() => onDrop(area.id_area)}
              >
                {/* Badge de estado */}
                <Badge
                  size="xs"
                  variant="light"
                  color={isActive ? "green" : "gray"}
                  radius="sm"
                  className="absolute top-3 right-3"
                >
                  {area.estado}
                </Badge>

                {/* Header del área */}
                <div className="flex items-center gap-2 pr-14">
                  <div className="w-7 h-7 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center border border-indigo-500/20 shrink-0">
                    <RectangleGroupIcon className="w-3.5 h-3.5" />
                  </div>
                  <h3 className="text-sm font-bold text-white leading-tight group-hover:text-indigo-300 transition-colors uppercase tracking-tight truncate">
                    {area.nombre}
                  </h3>
                  <Tooltip
                    label="Editar Área"
                    position="top"
                    withArrow
                    radius="md"
                  >
                    <ActionIcon
                      variant="subtle"
                      size="sm"
                      color="gray"
                      onClick={() => handleEditarArea(area)}
                      className="hover:bg-zinc-800 hover:text-indigo-300 shrink-0"
                      aria-label="Editar Área"
                    >
                      <PencilSquareIcon className="w-3.5 h-3.5" />
                    </ActionIcon>
                  </Tooltip>
                </div>

                {/* Lista de cargos (arrastrables entre áreas) */}
                <div className="flex flex-col flex-1 gap-1.5">
                  {cargosArea.length === 0 ? (
                    <Text size="xs" className="text-zinc-600 italic px-1">
                      Sin cargos. Arrastra uno aquí.
                    </Text>
                  ) : (
                    cargosArea.map((cargo) => {
                      const isUpdating = updatingId === cargo.id_cargo;
                      const isMoving = movingCargoId === cargo.id_cargo;
                      const isCargoActive = cargo.estado === EstadoBase.Activo;

                      return (
                        <div
                          key={cargo.id_cargo}
                          draggable={!isUpdating && !isMoving}
                          onDragStart={() => onDragStart(cargo.id_cargo)}
                          onDragEnd={onDragEnd}
                          className={`flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl border cursor-grab active:cursor-grabbing transition-all duration-150 ${
                            isCargoActive
                              ? "bg-zinc-800/50 border-zinc-700/50 hover:border-indigo-500/30"
                              : "bg-zinc-900/30 border-zinc-800/30 opacity-45"
                          } ${isMoving ? "opacity-50 pointer-events-none" : ""}`}
                        >
                          <Text
                            size="xs"
                            fw={600}
                            className="text-zinc-300 leading-tight truncate"
                          >
                            {cargo.nombre}
                          </Text>

                          <div className="flex items-center gap-0.5 shrink-0">
                            <Tooltip
                              label="Editar Cargo"
                              position="top"
                              withArrow
                            >
                              <ActionIcon
                                variant="subtle"
                                color="gray"
                                size="sm"
                                disabled={isUpdating || isMoving}
                                onClick={() => handleEditarCargo(cargo)}
                                aria-label="Editar Cargo"
                              >
                                <PencilSquareIcon className="w-3.5 h-3.5" />
                              </ActionIcon>
                            </Tooltip>

                            <Tooltip
                              label={isCargoActive ? "Desactivar" : "Activar"}
                              position="top"
                              withArrow
                            >
                              <ActionIcon
                                variant="subtle"
                                color={isCargoActive ? "teal" : "red"}
                                size="sm"
                                loading={isUpdating}
                                disabled={isUpdating || isMoving}
                                onClick={() => handleToggle(cargo.id_cargo)}
                                aria-label={
                                  isCargoActive
                                    ? "Desactivar Cargo"
                                    : "Activar Cargo"
                                }
                              >
                                <ArrowsRightLeftIcon className="w-3.5 h-3.5" />
                              </ActionIcon>
                            </Tooltip>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Botón añadir cargo */}
                <Button
                  size="xs"
                  variant="subtle"
                  leftSection={<PlusIcon className="w-3 h-3" />}
                  onClick={() => handleNuevoCargo(area)}
                  radius="md"
                  className="text-zinc-500 hover:text-indigo-300 hover:bg-indigo-500/10 w-full border border-dashed border-zinc-800 hover:border-indigo-500/30 transition-all"
                >
                  Añadir cargo
                </Button>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL GESTIÓN DE ÁREA */}
      <ModalEstandar
        opened={openedArea}
        close={handleCerrarArea}
        title={regArea.areaEdit ? "Editar Área" : "Nueva Área"}
        size="md"
        validateClose
      >
        <RegistroArea
          nombre={regArea.nombre}
          setNombre={regArea.setNombre}
          loading={regArea.loading}
          error={regArea.error}
          onSave={regArea.handleGuardar}
          onCancel={handleCerrarArea}
          esEdicion={!!regArea.areaEdit}
        />
      </ModalEstandar>

      {/* MODAL GESTIÓN DE CARGO */}
      <ModalEstandar
        opened={openedCargo}
        close={handleCerrarCargo}
        title={regCargo.cargoEdit ? "Editar Cargo" : "Nuevo Cargo"}
        size="sm"
        validateClose
      >
        <RegistroCargo
          nombre={regCargo.nombre}
          setNombre={regCargo.setNombre}
          idArea={regCargo.idArea}
          setIdArea={regCargo.setIdArea}
          areas={areas}
          loading={regCargo.loading}
          error={regCargo.error}
          onSave={regCargo.handleGuardar}
          onCancel={handleCerrarCargo}
          esEdicion={!!regCargo.cargoEdit}
        />
      </ModalEstandar>
    </div>
  );
};

export default OrganigramaPage;
