import { useState, useEffect, useCallback, useMemo } from "react";
import { OrganigramaService } from "../service/organigrama.service";
import { useNotify } from "../../../hooks/useNotify";
import type { RES_Area, RES_Cargo } from "../service/organigrama.responses";
import { EstadoBase } from "../../../shared/enums/_generic/estado-base";

const ordenarAreas = (lista: RES_Area[]): RES_Area[] =>
  [...lista].sort((a, b) =>
    a.nombre.localeCompare(b.nombre, "es", { sensitivity: "base" }),
  );

const ordenarCargos = (lista: RES_Cargo[]): RES_Cargo[] =>
  [...lista].sort((a, b) => {
    if (a.estado !== b.estado) {
      return a.estado === EstadoBase.Activo ? -1 : 1;
    }
    return a.nombre.localeCompare(b.nombre, "es", { sensitivity: "base" });
  });

export const useOrganigrama = () => {
  const { notifyError, notifySuccess } = useNotify();

  const [areas, setAreas] = useState<RES_Area[]>([]);
  const [loading, setLoading] = useState(false);
  const [busquedaAreas, setBusquedaAreas] = useState("");
  const [movingCargoId, setMovingCargoId] = useState<number | null>(null);

  const listarAreas = useCallback(async () => {
    setLoading(true);
    try {
      const resp = await OrganigramaService.get_areas(true);
      if (resp.success) {
        const normalizadas = ordenarAreas(
          resp.data.map((area) => ({
            ...area,
            cargos: ordenarCargos(area.cargos ?? []),
          })),
        );
        setAreas(normalizadas);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    listarAreas();
  }, [listarAreas]);

  const areasFiltradas = useMemo(() => {
    const q = busquedaAreas.toLowerCase().trim();
    if (!q) return areas;
    return areas.filter(
      (area) =>
        area.nombre.toLowerCase().includes(q) ||
        area.cargos?.some((c) => c.nombre.toLowerCase().includes(q)),
    );
  }, [areas, busquedaAreas]);

  const onAreaGuardado = useCallback((area: RES_Area) => {
    setAreas((prev) => {
      const existente = prev.find((a) => a.id_area === area.id_area);
      const areaNormalizada: RES_Area = {
        ...area,
        cargos: ordenarCargos(area.cargos ?? existente?.cargos ?? []),
      };

      const actualizada = existente
        ? prev.map((a) => (a.id_area === area.id_area ? areaNormalizada : a))
        : [...prev, areaNormalizada];

      return ordenarAreas(actualizada);
    });
  }, []);

  const onCargoGuardado = useCallback((cargo: RES_Cargo) => {
    setAreas((prev) =>
      prev.map((area) => {
        const cargosActuales = area.cargos ?? [];
        const sinEsteCargo = cargosActuales.filter(
          (c) => c.id_cargo !== cargo.id_cargo,
        );

        if (area.id_area === cargo.id_area) {
          const nuevosCargos = ordenarCargos([...sinEsteCargo, cargo]);
          return {
            ...area,
            cargos: nuevosCargos,
            cantidad_cargos: nuevosCargos.filter(
              (c) => c.estado === EstadoBase.Activo,
            ).length,
          };
        }

        if (sinEsteCargo.length !== cargosActuales.length) {
          return {
            ...area,
            cargos: sinEsteCargo,
            cantidad_cargos: sinEsteCargo.filter(
              (c) => c.estado === EstadoBase.Activo,
            ).length,
          };
        }

        return area;
      }),
    );
  }, []);

  const handleMoverCargo = useCallback(
    async (id_cargo: number, id_area_destino: number) => {
      let cargoEncontrado: RES_Cargo | undefined;
      let areaOrigen: number | null = null;

      for (const area of areas) {
        const match = area.cargos?.find((c) => c.id_cargo === id_cargo);
        if (match) {
          cargoEncontrado = match;
          areaOrigen = area.id_area;
          break;
        }
      }

      if (!cargoEncontrado || areaOrigen === id_area_destino) return;

      setMovingCargoId(id_cargo);
      try {
        const resp = await OrganigramaService.actualizar_area_cargo(
          id_cargo,
          id_area_destino,
        );
        if (!resp.success) {
          notifyError(resp.message);
          return;
        }

        onCargoGuardado(resp.data);
        notifySuccess("Cargo movido correctamente");
      } catch (err) {
        console.error(err);
        notifyError("Error al mover el cargo");
      } finally {
        setMovingCargoId(null);
      }
    },
    [areas, notifyError, notifySuccess, onCargoGuardado],
  );

  const handleCambiarEstadoCargo = useCallback(async (id_cargo: number) => {
    try {
      const resp = await OrganigramaService.cambiar_estado_cargo(id_cargo);
      if (!resp.success) return;

      setAreas((prev) =>
        prev.map((area) => {
          const cargosActuales = area.cargos ?? [];
          if (!cargosActuales.some((c) => c.id_cargo === id_cargo)) {
            return area;
          }

          const actualizados = ordenarCargos(
            cargosActuales.map((c) =>
              c.id_cargo === id_cargo
                ? {
                    ...c,
                    estado:
                      c.estado === EstadoBase.Activo
                        ? EstadoBase.Inactivo
                        : EstadoBase.Activo,
                  }
                : c,
            ),
          );

          return {
            ...area,
            cargos: actualizados,
            cantidad_cargos: actualizados.filter(
              (c) => c.estado === EstadoBase.Activo,
            ).length,
          };
        }),
      );
    } catch (err) {
      console.error(err);
    }
  }, []);

  return {
    areas,
    loading,
    movingCargoId,
    busquedaAreas,
    setBusquedaAreas,
    areasFiltradas,
    recargar: listarAreas,
    onAreaGuardado,
    onCargoGuardado,
    handleMoverCargo,
    handleCambiarEstadoCargo,
  };
};
