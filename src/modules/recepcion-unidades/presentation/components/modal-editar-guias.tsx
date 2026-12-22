import { useEffect, useMemo, useState } from "react";
import { IconDeviceFloppy, IconLock, IconPlus, IconTrash } from "@tabler/icons-react";
import { ModalTsx } from "../../../../presentation/utils/modal-tsx";
import {
  Boton,
  BotonIcono,
  CampoSeleccion,
  CampoTexto,
} from "../../../../presentation/utils/ui-tsx";
import { SelectorArchivo } from "../../../../presentation/utils/archivo/selector-archivo";
import { AuxService } from "../../../../service/auxiliar.service";
import type { RES_Proveedor } from "../../../../service/responses/proveedor";
import { RecepcionUnidadesService } from "../../service/recepcion-unidades.service";
import type { RecepcionUnidadResponse } from "../../service/recepcion-unidades.responses";
import type { IGuiaUnificada } from "../../service/recepcion-unidades.requests";
import { EstadoPesaje } from "../../../../shared/enums/_generic/estado-pesaje";
import { useNotify } from "../../../../hooks/useNotify";

interface Props {
  opened: boolean;
  recepcion: RecepcionUnidadResponse | null;
  onClose: () => void;
  onGuardada: (actualizada: RecepcionUnidadResponse) => void;
}

/** Bloque editable de guías (lleva una clave propia para poder agregarlo/quitarlo). */
interface BloqueGuia extends IGuiaUnificada {
  clave: string;
}

let contadorBloques = 0;

const nuevaClave = (): string => {
  contadorBloques += 1;
  return `guia-${contadorBloques}`;
};

/**
 * Edición de las guías de INGRESO de una recepción de unidad.
 *
 * Un bloque por proveedor: el proveedor, sus guías (remitente y transportista)
 * y sus archivos son editables. Se pueden agregar y quitar bloques.
 *
 * Si la guía se registró en una PROGRAMACIÓN queda bloqueada: el backend lo
 * rechaza con `campos_bloqueados`.
 */
export const ModalEditarGuias = ({
  opened,
  recepcion,
  onClose,
  onGuardada,
}: Props) => {
  const { notifySuccess, notifyError } = useNotify();

  const [bloques, setBloques] = useState<BloqueGuia[]>([]);
  /** Archivos nuevos por clave de bloque. */
  const [archivosNuevos, setArchivosNuevos] = useState<
    Record<string, { guia_remitente?: File; guia_transportista?: File }>
  >({});
  const [catalogoProveedores, setCatalogoProveedores] = useState<RES_Proveedor[]>(
    [],
  );
  const [loadingProveedores, setLoadingProveedores] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Precarga al abrir (ajuste durante el render, igual que el modal de campos).
  const [prevAbierto, setPrevAbierto] = useState(opened);
  const [prevRecepcionId, setPrevRecepcionId] = useState(recepcion?.id ?? null);

  const seAbrio = opened !== prevAbierto;
  const cambioRecepcion = (recepcion?.id ?? null) !== prevRecepcionId;

  if (seAbrio || cambioRecepcion) {
    setPrevAbierto(opened);
    setPrevRecepcionId(recepcion?.id ?? null);

    if (opened && recepcion) {
      setBloques(
        (recepcion.guias ?? []).map((g) => ({
          clave: nuevaClave(),
          id: g.id ?? null,
          momento: "Entrada",
          emisor: g.emisor ?? (g.es_interno ? "Empresa" : "Proveedor"),
          id_empresa_emisora: g.id_empresa_emisora ?? null,
          id_cliente_emisor: g.id_cliente_emisor ?? null,
          id_proveedor_emisor: g.id_proveedor_emisor ?? (g.id_proveedor > 0 ? g.id_proveedor : null),
          id_proveedor: g.id_proveedor,
          guia_remitente: g.guia_remitente ?? "",
          guia_transportista: g.guia_transportista ?? "",
          guia_remitente_archivo: g.guia_remitente_archivo ?? null,
          guia_transportista_archivo: g.guia_transportista_archivo ?? null,
          campos_bloqueados: g.campos_bloqueados ?? [],
          es_interno: g.es_interno ?? g.emisor === "Empresa",
        })),
      );
      setArchivosNuevos({});
    }
  }

  // Catálogo de proveedores: hace falta el completo para poder cambiarlos.
  useEffect(() => {
    if (!opened) return;

    let cancelado = false;
    setLoadingProveedores(true);

    AuxService.get_proveedores()
      .then((prov) => {
        if (cancelado) return;
        setCatalogoProveedores(
          prov.data ?? (prov as unknown as RES_Proveedor[]),
        );
      })
      .catch((e) => {
        console.error(e);
      })
      .finally(() => {
        if (!cancelado) setLoadingProveedores(false);
      });

    return () => {
      cancelado = true;
    };
  }, [opened]);

  /** Opciones del selector: los proveedores de la carga van marcados. */
  const proveedoresOptions = useMemo(() => {
    const idsCarga = new Set(
      (recepcion?.proveedores ?? []).map((p) => p.id_proveedor),
    );
    return catalogoProveedores.map((p) => ({
      value: String(p.id_proveedor),
      label: idsCarga.has(p.id_proveedor)
        ? `✓ ${p.razon_social}`
        : p.razon_social,
    }));
  }, [catalogoProveedores, recepcion?.proveedores]);

  if (!recepcion) return null;

  const estaPesada = Boolean(
    recepcion.estado_pesaje &&
      recepcion.estado_pesaje !== EstadoPesaje.SinPesar,
  );

  /** Actualiza un bloque por su clave. */
  const actualizarGuia = (clave: string, patch: Partial<BloqueGuia>) => {
    setBloques((prev) =>
      prev.map((b) => (b.clave === clave ? { ...b, ...patch } : b)),
    );
  };

  /** Agrega un bloque nuevo (con el primer proveedor disponible). */
  const agregarBloque = () => {
    const usados = new Set(
      bloques
        .filter((b) => (b.emisor ?? "Proveedor") === "Proveedor" && b.id_proveedor > 0)
        .map((b) => b.id_proveedor),
    );
    const disponible = catalogoProveedores.find((p) => !usados.has(p.id_proveedor));
    const proveedorInicial = disponible?.id_proveedor ?? 0;
    setBloques((prev) => [
      ...prev,
      {
        clave: nuevaClave(),
        id: null,
        momento: "Entrada",
        emisor: "Proveedor",
        id_empresa_emisora: null,
        id_cliente_emisor: null,
        id_proveedor_emisor: proveedorInicial > 0 ? proveedorInicial : null,
        id_proveedor: proveedorInicial,
        guia_remitente: "",
        guia_transportista: "",
        guia_remitente_archivo: null,
        guia_transportista_archivo: null,
        es_interno: false,
      },
    ]);
  };

  /** Quita un bloque y sus archivos nuevos. */
  const quitarBloque = (clave: string) => {
    setBloques((prev) => prev.filter((b) => b.clave !== clave));
    setArchivosNuevos((prev) => {
      const siguiente = { ...prev };
      delete siguiente[clave];
      return siguiente;
    });
  };

  /** Quita el archivo ya guardado de una guía (queda en null). */
  const quitarArchivo = (
    clave: string,
    campo: "guia_remitente_archivo" | "guia_transportista_archivo",
  ) => {
    actualizarGuia(clave, { [campo]: null });
  };

  const setArchivoNuevo = (
    clave: string,
    campo: "guia_remitente" | "guia_transportista",
    archivo: File | null,
  ) => {
    setArchivosNuevos((prev) => {
      const siguiente = { ...prev };
      const delBloque = { ...(prev[clave] ?? {}) };

      if (archivo) {
        delBloque[campo] = archivo;
      } else {
        delete delBloque[campo];
      }

      siguiente[clave] = delBloque;
      return siguiente;
    });
  };

  const handleGuardar = async () => {
    const proveedoresVistos = new Set<number>();
    for (const b of bloques) {
      const emisor = b.emisor ?? (b.es_interno ? "Empresa" : "Proveedor");
      if (emisor === "Proveedor" && b.id_proveedor > 0) {
        if (proveedoresVistos.has(b.id_proveedor)) {
          notifyError(
            "Solo se permite 1 guía de Entrada por proveedor en la misma recepción (máximo 2 en total: 1 Entrada y 1 Salida).",
          );
          return;
        }
        proveedoresVistos.add(b.id_proveedor);
      }
    }

    setSubmitting(true);
    try {
      const actualizadas: IGuiaUnificada[] = bloques.map((b) => {
        const emisor = b.emisor ?? (b.es_interno ? "Empresa" : "Proveedor");
        return {
          id: b.id ?? null,
          momento: "Entrada",
          emisor,
          id_empresa_emisora: b.id_empresa_emisora ?? null,
          id_cliente_emisor: emisor === "Cliente" ? (b.id_cliente_emisor ?? null) : null,
          id_proveedor_emisor:
            emisor === "Proveedor" && b.id_proveedor > 0 ? b.id_proveedor : null,
          id_proveedor: emisor === "Proveedor" ? b.id_proveedor : 0,
          guia_remitente: b.guia_remitente.trim().toUpperCase(),
          guia_transportista: b.guia_transportista.trim().toUpperCase(),
          guia_remitente_archivo: b.guia_remitente_archivo,
          guia_transportista_archivo: b.guia_transportista_archivo,
          campos_bloqueados: b.campos_bloqueados ?? [],
          es_interno: emisor === "Empresa",
        };
      });

      // Los archivos nuevos se indexan por la posición de la guía: es como
      // los empareja el backend (`guias_archivos[<índice>][guia_*]`).
      const archivosPorPosicion: Record<
        number,
        { guia_remitente?: File; guia_transportista?: File }
      > = {};
      bloques.forEach((bloque, indice) => {
        const archivos = archivosNuevos[bloque.clave];
        if (archivos?.guia_remitente || archivos?.guia_transportista) {
          archivosPorPosicion[indice] = archivos;
        }
      });

      await RecepcionUnidadesService.setGuias(
        recepcion.id,
        actualizadas,
        archivosPorPosicion,
      );

      // Se relee la recepción: la fila del listado se repinta con lo que
      // realmente quedó guardado (guías, archivos y proveedores).
      const actualizada = await RecepcionUnidadesService.getRecepcion(
        recepcion.id,
      );

      notifySuccess("Guías actualizadas correctamente");
      onGuardada(actualizada);
      onClose();
    } catch (e) {
      console.error(e);
      notifyError(
        e instanceof Error
          ? e.message
          : "No se pudieron actualizar las guías de la recepción.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalTsx
      opened={opened}
      onClose={onClose}
      title="Editar Guías de Ingreso"
      ancho="md"
      validateClose
      compacto
      footer={
        <div className="flex items-center justify-end gap-2">
          <Boton
            variante="fantasma"
            onClick={onClose}
            disabled={submitting}
            className="text-zinc-400 hover:text-white"
          >
            Cerrar
          </Boton>
          <Boton
            variante="primario"
            onClick={() => void handleGuardar()}
            cargando={submitting}
            disabled={submitting || estaPesada}
          >
            <IconDeviceFloppy size={16} />
            Guardar Guías
          </Boton>
        </div>
      }
    >
      <div className="flex flex-col gap-3">
        {bloques.length === 0 ? (
          <p className="py-6 text-center text-sm italic text-zinc-500">
            La unidad no tiene guías registradas.
          </p>
        ) : (
          bloques.map((bloque) => {
            const bloqueados = bloque.campos_bloqueados ?? [];
            const tieneBloqueos = bloqueados.length > 0;
            const remitenteBloqueado =
              estaPesada || bloqueados.includes("guia_remitente");
            const transportistaBloqueado =
              estaPesada || bloqueados.includes("guia_transportista");
            const archivoRemitenteBloqueado =
              estaPesada || bloqueados.includes("guia_remitente_archivo");
            const archivoTransportistaBloqueado =
              estaPesada || bloqueados.includes("guia_transportista_archivo");

            return (
              <div
                key={bloque.clave}
                className="space-y-3 rounded-lg border border-zinc-800 p-3"
              >
                <div className="flex items-center gap-2">
                  {/* Emisor del bloque */}
                  <div className="min-w-0 flex-1">
                    {bloque.emisor === "Empresa" || bloque.es_interno ? (
                      <p className="text-sm font-semibold text-zinc-300">
                        Guías internas de la empresa
                      </p>
                    ) : bloque.emisor === "Cliente" ? (
                      <p className="text-sm font-semibold text-zinc-300">
                        {recepcion.clientes?.find(
                          (c) => c.id_cliente === bloque.id_cliente_emisor,
                        )?.razon_social ?? "Guía de Cliente"}
                      </p>
                    ) : (
                      <CampoSeleccion
                        label="Proveedor"
                        placeholder={
                          loadingProveedores ? "Cargando..." : "Seleccione"
                        }
                        opciones={proveedoresOptions}
                        valor={
                          bloque.id_proveedor > 0
                            ? String(bloque.id_proveedor)
                            : null
                        }
                        onChange={(val) => {
                          const nextId = val ? Number(val) : 0;
                          actualizarGuia(bloque.clave, {
                            id_proveedor: nextId,
                            id_proveedor_emisor: nextId > 0 ? nextId : null,
                            emisor: "Proveedor",
                          });
                        }}
                        deshabilitado={
                          loadingProveedores ||
                          submitting ||
                          estaPesada ||
                          tieneBloqueos
                        }
                        buscable
                      />
                    )}
                  </div>
                  <BotonIcono
                    etiqueta={
                      tieneBloqueos
                        ? "No se puede quitar: contiene campos registrados en la programación"
                        : "Quitar bloque de guías"
                    }
                    color="rojo"
                    onClick={() => quitarBloque(bloque.clave)}
                    disabled={submitting || estaPesada || tieneBloqueos}
                  >
                    <IconTrash size={16} />
                  </BotonIcono>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <CampoTexto
                    label="Guía Remitente"
                    placeholder="Ej. 001-123456"
                    value={bloque.guia_remitente}
                    onChange={(e) =>
                      actualizarGuia(bloque.clave, {
                        guia_remitente: e.currentTarget.value.toUpperCase(),
                      })
                    }
                    disabled={remitenteBloqueado || submitting}
                    readOnly={remitenteBloqueado}
                  />
                  <CampoTexto
                    label="Guía Transportista (opcional)"
                    placeholder="Ej. 001-123456"
                    value={bloque.guia_transportista}
                    onChange={(e) =>
                      actualizarGuia(bloque.clave, {
                        guia_transportista: e.currentTarget.value.toUpperCase(),
                      })
                    }
                    disabled={transportistaBloqueado || submitting}
                    readOnly={transportistaBloqueado}
                  />
                </div>

                {/* Archivos de las guías: se ven, se reemplazan y se quitan. */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <p className="text-sm font-semibold text-zinc-400">
                      Archivo Guía Remitente
                    </p>
                    <SelectorArchivo
                      label="Sin archivo"
                      accept="application/pdf,image/*"
                      archivo={
                        archivosNuevos[bloque.clave]?.guia_remitente ?? null
                      }
                      archivoExistente={
                        archivosNuevos[bloque.clave]?.guia_remitente
                          ? null
                          : bloque.guia_remitente_archivo
                      }
                      onQuitarExistente={
                        archivoRemitenteBloqueado
                          ? undefined
                          : () =>
                              quitarArchivo(
                                bloque.clave,
                                "guia_remitente_archivo",
                              )
                      }
                      disabled={submitting || archivoRemitenteBloqueado}
                      onChange={(archivo) =>
                        setArchivoNuevo(bloque.clave, "guia_remitente", archivo)
                      }
                    />
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-sm font-semibold text-zinc-400">
                      Archivo Guía Transportista
                    </p>
                    <SelectorArchivo
                      label="Sin archivo"
                      accept="application/pdf,image/*"
                      archivo={
                        archivosNuevos[bloque.clave]?.guia_transportista ?? null
                      }
                      archivoExistente={
                        archivosNuevos[bloque.clave]?.guia_transportista
                          ? null
                          : bloque.guia_transportista_archivo
                      }
                      onQuitarExistente={
                        archivoTransportistaBloqueado
                          ? undefined
                          : () =>
                              quitarArchivo(
                                bloque.clave,
                                "guia_transportista_archivo",
                              )
                      }
                      disabled={submitting || archivoTransportistaBloqueado}
                      onChange={(archivo) =>
                        setArchivoNuevo(
                          bloque.clave,
                          "guia_transportista",
                          archivo,
                        )
                      }
                    />
                  </div>
                </div>

                {estaPesada ? (
                  <div className="flex items-center gap-2 text-xs text-amber-300">
                    <IconLock size={14} />
                    La unidad ya inició o completó pesaje en balanza: no se puede
                    modificar.
                  </div>
                ) : tieneBloqueos ? (
                  <div className="flex items-center gap-2 text-xs text-zinc-400">
                    <IconLock size={14} />
                    Los campos registrados en la programación están bloqueados.
                  </div>
                ) : null}
              </div>
            );
          })
        )}

        {/* Agregar otro bloque de guías */}
        <Boton
          variante="secundario"
          onClick={agregarBloque}
          disabled={submitting}
          className="w-full border-zinc-700 bg-zinc-800/80 text-zinc-100 hover:bg-zinc-700/80"
        >
          <IconPlus size={18} />
          Agregar guía
        </Boton>
      </div>
    </ModalTsx>
  );
};
