import { Stack } from "@mantine/core";
import { useTitlePage } from "../../../../hooks/useTitlePage";
import { usePlantasDestino } from "../../hooks/usePlantasDestino";
import { RegistroPlanta } from "../registro-planta/registro-planta";
import { CuentasBancariasGenerico } from "../../../../presentation/utils/cuentas-bancarias";
import { useState } from "react";
import type {
  CuentaBancariaPlantaResponse,
  PlantaDestinoResponse,
} from "../../service/plantas-destino.responses";
import { Filtros } from "./components/filtros";
import { Planta } from "./components/planta";
import { ModalPuntosLlegada } from "./components/ModalPuntosLlegada";
import { ModalEstandar } from "../../../../presentation/utils/modal-estandar";
import { plantaCuentasAdapter } from "../../service/cuentas-bancarias.adapter";

export const PlantasDestinoPage = () => {
  useTitlePage("Clientes");
  
  const {
    plantas,
    loading,
    togglingIds,
    searchQuery,
    setSearchQuery,
    filtroTipo,
    setFiltroTipo,
    insertPlanta,
    updatePlanta,
    toggleEstado,
    actualizarCantidadCuentasPlanta,
    actualizarCantidadPuntosLlegadaPlanta,
  } = usePlantasDestino();

  const [openRegistro, setOpenRegistro] = useState(false);
  const [plantaAEditar, setPlantaAEditar] = useState<PlantaDestinoResponse | null>(null);
  const [selectedPlantaCuentas, setSelectedPlantaCuentas] = useState<PlantaDestinoResponse | null>(null);
  const [selectedPlantaPuntosLlegada, setSelectedPlantaPuntosLlegada] =
    useState<PlantaDestinoResponse | null>(null);

  return (
    <div className="space-y-6 animate-fade-in">
      <Stack gap="md">
        <Filtros
          onOpenRegistro={() => setOpenRegistro(true)}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          filtroTipo={filtroTipo}
          setFiltroTipo={setFiltroTipo}
        />

        <Planta
          plantas={plantas}
          loading={loading}
          togglingIds={togglingIds}
          onOpenCuentas={(p) => setSelectedPlantaCuentas(p)}
          onOpenPuntosLlegada={(p) => setSelectedPlantaPuntosLlegada(p)}
          onEdit={(p) => setPlantaAEditar(p)}
          onToggleEstado={toggleEstado}
        />
      </Stack>

      {/* Modal: Registro de Planta */}
      <ModalEstandar
        opened={openRegistro}
        close={() => setOpenRegistro(false)}
        title="Nuevo Cliente"
        size="lg"
        validateClose
      >
        <RegistroPlanta
          onCancel={() => setOpenRegistro(false)}
          onSuccess={(p) => {
            insertPlanta(p);
            setOpenRegistro(false);
          }}
        />
      </ModalEstandar>

      {/* Modal: Editar Planta */}
      <ModalEstandar
        opened={!!plantaAEditar}
        close={() => setPlantaAEditar(null)}
        title={plantaAEditar ? `Editar Cliente: ${plantaAEditar.razon_social}` : ""}
        size="lg"
        validateClose
      >
        {plantaAEditar && (
          <RegistroPlanta
            planta={plantaAEditar}
            onCancel={() => setPlantaAEditar(null)}
            onSuccess={(p) => {
              updatePlanta(p);
              setPlantaAEditar(null);
            }}
          />
        )}
      </ModalEstandar>

      {/* Modal: Gestión de Cuentas Bancarias */}
      <ModalEstandar
        opened={!!selectedPlantaCuentas}
        close={() => setSelectedPlantaCuentas(null)}
        title={selectedPlantaCuentas ? `Cuentas Bancarias: ${selectedPlantaCuentas.razon_social}` : ""}
        size="xl"
      >
        {selectedPlantaCuentas && (
          <CuentasBancariasGenerico<
            CuentaBancariaPlantaResponse,
            PlantaDestinoResponse
          >
            entity={selectedPlantaCuentas}
            adapter={plantaCuentasAdapter}
            onCuentasCountChange={(count) => {
              actualizarCantidadCuentasPlanta(selectedPlantaCuentas.id, count);
            }}
          />
        )}
      </ModalEstandar>

      {/* Modal: Gestión de Puntos de Llegada */}
      <ModalEstandar
        opened={!!selectedPlantaPuntosLlegada}
        close={() => setSelectedPlantaPuntosLlegada(null)}
        title={
          selectedPlantaPuntosLlegada
            ? `Puntos de Llegada: ${selectedPlantaPuntosLlegada.razon_social}`
            : ""
        }
        size="lg"
      >
        {selectedPlantaPuntosLlegada && (
          <ModalPuntosLlegada
            planta={selectedPlantaPuntosLlegada}
            onCantidadChange={(count) =>
              actualizarCantidadPuntosLlegadaPlanta(
                selectedPlantaPuntosLlegada.id,
                count,
              )
            }
          />
        )}
      </ModalEstandar>
    </div>
  );
};
