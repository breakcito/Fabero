import { useState, useEffect, useMemo } from "react";
import {
  Stack,
  Group,
  TextInput,
  Button,
  Text,
  ActionIcon,
  Tooltip,
  Loader,
  Badge,
} from "@mantine/core";
import {
  IconSearch,
  IconPlus,
  IconPencil,
  IconMapPin,
} from "@tabler/icons-react";
import { useNotify } from "../../../../../hooks/useNotify";
import { PlantasDestinoService } from "../../../service/plantas-destino.service";
import { ModalEstandar } from "../../../../../presentation/utils/modal-estandar";
import { RegistroPuntoLlegada } from "../../registro-punto-llegada/registro-punto-llegada";
import { EstadoBase } from "../../../../../shared/enums/_generic/estado-base";
import type {
  PlantaDestinoResponse,
  RES_PuntoLlegadaCliente,
} from "../../../service/plantas-destino.responses";

interface Props {
  planta: PlantaDestinoResponse;
  onCantidadChange?: (cantidadActivos: number) => void;
}

export const ModalPuntosLlegada = ({ planta, onCantidadChange }: Props) => {
  const { notifySuccess, notifyError } = useNotify();

  const [puntos, setPuntos] = useState<RES_PuntoLlegadaCliente[]>([]);
  const [loading, setLoading] = useState(false);
  const [togglingIds, setTogglingIds] = useState<Record<number, boolean>>({});
  const [searchQuery, setSearchQuery] = useState("");

  const [openRegistro, setOpenRegistro] = useState(false);
  const [puntoAEditar, setPuntoAEditar] =
    useState<RES_PuntoLlegadaCliente | null>(null);

  const fetchPuntos = async () => {
    setLoading(true);
    try {
      const data = await PlantasDestinoService.getPuntosLlegada(planta.id);
      setPuntos(data);
      const activos = data.filter((p) => p.estado === EstadoBase.Activo).length;
      onCantidadChange?.(activos);
    } catch (e) {
      console.error(e);
      notifyError("Error al cargar los puntos de llegada");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPuntos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planta.id]);

  const puntosFiltrados = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return puntos;
    return puntos.filter(
      (p) =>
        p.direccion.toLowerCase().includes(query) ||
        (p.departamento && p.departamento.toLowerCase().includes(query)) ||
        (p.provincia && p.provincia.toLowerCase().includes(query)) ||
        (p.distrito && p.distrito.toLowerCase().includes(query)),
    );
  }, [puntos, searchQuery]);

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const handleToggleEstado = async (punto: RES_PuntoLlegadaCliente) => {
    const nuevoEstado =
      punto.estado === EstadoBase.Activo
        ? EstadoBase.Inactivo
        : EstadoBase.Activo;

    setTogglingIds((prev) => ({ ...prev, [punto.id]: true }));
    try {
      await PlantasDestinoService.cambiarEstadoPuntoLlegada(
        punto.id,
        nuevoEstado,
      );
      notifySuccess(
        `Punto de llegada ${nuevoEstado === EstadoBase.Activo ? "activado" : "inactivado"} correctamente`,
      );
      await fetchPuntos();
    } catch (e) {
      console.error(e);
      notifyError("Error al cambiar el estado del punto de llegada");
    } finally {
      setTogglingIds((prev) => {
        const copy = { ...prev };
        delete copy[punto.id];
        return copy;
      });
    }
  };

  return (
    <Stack gap="lg" className="p-1">
      <div className="flex flex-col gap-3">
        <Group justify="space-between" align="center">
          <Group gap="xs">
            <TextInput
              placeholder="Buscar por dirección o ubigeo..."
              radius="lg"
              size="xs"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.currentTarget.value)}
              leftSection={<IconSearch size={14} className="text-zinc-500" />}
              classNames={{
                input:
                  "bg-zinc-900/50 border-zinc-800 text-white focus:border-zinc-300 transition-all w-64",
              }}
            />
            <Button
              onClick={() => setOpenRegistro(true)}
              radius="lg"
              size="xs"
              leftSection={<IconPlus size={16} />}
              className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-950/30"
            >
              Registrar Punto de Llegada
            </Button>
          </Group>
        </Group>

        {loading ? (
          <div className="flex flex-col items-center justify-center p-12 bg-zinc-900/20 rounded-xl border border-zinc-800/50">
            <Loader color="indigo" type="bars" size="sm" />
            <Text
              size="xs"
              mt="sm"
              className="text-zinc-500 font-medium uppercase tracking-widest"
            >
              Cargando puntos de llegada...
            </Text>
          </div>
        ) : puntosFiltrados.length > 0 ? (
          <div className="flex flex-col gap-2.5 max-h-80 overflow-y-auto pr-1 custom-scrollbar">
            {puntosFiltrados.map((p) => {
              const isToggling = !!togglingIds[p.id];
              const ubigeo = [p.departamento, p.provincia, p.distrito]
                .filter(Boolean)
                .join(" / ");

              return (
                <div
                  key={p.id}
                  className="group p-3 bg-zinc-900/35 border border-zinc-800/50 rounded-xl hover:bg-zinc-800/30 hover:border-zinc-700/40 transition-all duration-200"
                >
                  <Group justify="space-between" align="center" wrap="nowrap">
                    <Group gap="sm" wrap="nowrap" className="min-w-0">
                      <div className="p-2 bg-zinc-950/60 rounded-lg text-zinc-400 group-hover:text-teal-400 transition-colors shrink-0">
                        <IconMapPin size={18} stroke={1.5} />
                      </div>
                      <div className="min-w-0">
                        <Group gap="xs" align="center" wrap="nowrap">
                          <Text
                            size="sm"
                            fw={500}
                            className="text-zinc-200 truncate"
                            title={p.direccion}
                          >
                            {p.direccion}
                          </Text>
                          <Badge
                            color={
                              p.estado === EstadoBase.Activo ? "green" : "gray"
                            }
                            variant="light"
                            size="xs"
                            radius="xl"
                            className="shrink-0"
                          >
                            {p.estado}
                          </Badge>
                        </Group>
                        <Text
                          size="xs"
                          className="text-zinc-500 font-medium truncate"
                        >
                          {ubigeo || "Sin ubigeo"}
                        </Text>
                      </div>
                    </Group>

                    <Group gap="xs" wrap="nowrap" className="shrink-0">
                      <Tooltip label="Editar Punto de Llegada" withArrow>
                        <ActionIcon
                          variant="subtle"
                          color="blue"
                          radius="xl"
                          size="md"
                          disabled={isToggling}
                          onClick={() => setPuntoAEditar(p)}
                        >
                          <IconPencil size={16} stroke={1.5} />
                        </ActionIcon>
                      </Tooltip>

                      {/* <Tooltip
                        label={
                          p.estado === EstadoBase.Activo
                            ? "Inactivar Punto"
                            : "Activar Punto"
                        }
                        withArrow
                      >
                        <ActionIcon
                          variant="subtle"
                          color={
                            p.estado === EstadoBase.Activo ? "orange" : "green"
                          }
                          radius="xl"
                          size="md"
                          loading={isToggling}
                          disabled={isToggling}
                          onClick={() => handleToggleEstado(p)}
                        >
                          <IconPower size={16} stroke={1.5} />
                        </ActionIcon>
                      </Tooltip> */}
                    </Group>
                  </Group>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center p-12 bg-zinc-900/20 border border-dashed border-zinc-800 rounded-xl">
            <IconMapPin size={40} className="text-zinc-700 mb-2" stroke={1} />
            <Text size="sm" className="text-zinc-500">
              Este cliente no tiene puntos de llegada registrados.
            </Text>
          </div>
        )}
      </div>

      {/* Sub-Modal: Registrar Punto de Llegada */}
      <ModalEstandar
        opened={openRegistro}
        close={() => setOpenRegistro(false)}
        title="Registrar Punto de Llegada"
        size="lg"
        validateClose
      >
        <RegistroPuntoLlegada
          idCliente={planta.id}
          onCancel={() => setOpenRegistro(false)}
          onSuccess={async () => {
            setOpenRegistro(false);
            await fetchPuntos();
          }}
        />
      </ModalEstandar>

      {/* Sub-Modal: Editar Punto de Llegada */}
      <ModalEstandar
        opened={!!puntoAEditar}
        close={() => setPuntoAEditar(null)}
        title="Editar Punto de Llegada"
        size="lg"
        validateClose
      >
        {puntoAEditar && (
          <RegistroPuntoLlegada
            idCliente={planta.id}
            punto={puntoAEditar}
            onCancel={() => setPuntoAEditar(null)}
            onSuccess={async () => {
              setPuntoAEditar(null);
              await fetchPuntos();
            }}
          />
        )}
      </ModalEstandar>
    </Stack>
  );
};
