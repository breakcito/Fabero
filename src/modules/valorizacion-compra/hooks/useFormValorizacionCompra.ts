import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { TipoPagoValorizacionCompra } from "../../../shared/enums/valorizacion-compra/tipo-pago-valorizacion-compra";
import { AuxService } from "../../../service/auxiliar.service";
import type { RES_ContactoProveedor } from "../../proveedores-mineros/service/proveedores.responses";
import { ValorizacionCompraService } from "../service/valorizacion-compra.service";
import { useNotify } from "../../../hooks/useNotify";
import {
  MAX_ELEMENTOS_POR_PROPUESTA,
  MAX_LOTES_POR_PROPUESTA,
  MENSAJE_MAX_LOTES,
} from "../presentation/utils/valorizacion-limites.utils";
import type { IArchivo } from "../../../shared/interfaces/archivo";
import type {
  REQ_ValorizacionDetalleItem,
  REQ_ValorizacionAnticipoItem,
} from "../service/valorizacion-compra.requests";
import type {
  RES_ValorizacionCompra,
  RES_ValorizacionCompraDetalle,
} from "../service/valorizacion-compra.responses";

interface ConcesionItem {
  id: number;
  nombre: string;
  codigo_reinfo: string;
  procedencia: string;
}

interface CuentaItem {
  id: number;
  banco_nombre: string;
  numero_cuenta: string;
  moneda: string;
  es_para_detraccion: boolean;
}

interface AnticipoDisponibleItem {
  id: number;
  factura: string | null;
  serie_factura: string;
  numero_factura: string;
  saldo_inicial: number;
  saldo_actual: number;
  created_at: string;
}

interface Props {
  opened?: boolean;
  valorizacionEditar?: RES_ValorizacionCompra | null;
  onSuccess: (valorizacionGuardada?: RES_ValorizacionCompra) => void;
}

const nowIsoDateTime = (): string => {
  const d = new Date();
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

const basename = (path: string): string => {
  const normalized = path.replace(/\\/g, "/");
  return normalized.substring(normalized.lastIndexOf("/") + 1) || path;
};

const extractExtension = (name: string): string | null => {
  const idx = name.lastIndexOf(".");
  return idx > 0 ? name.substring(idx + 1) : null;
};

const mapEvidenciasToArchivos = (evidencias: unknown): IArchivo[] => {
  if (!evidencias) return [];

  let rawList: unknown[] = [];
  if (Array.isArray(evidencias)) {
    rawList = evidencias;
  } else if (typeof evidencias === "string") {
    try {
      const parsed = JSON.parse(evidencias);
      if (Array.isArray(parsed)) {
        rawList = parsed;
      } else if (typeof parsed === "string") {
        rawList = [parsed];
      }
    } catch {
      if (evidencias.trim().length > 0) {
        rawList = [evidencias];
      }
    }
  }

  const backendUrl = import.meta.env.VITE_API_URL || "";
  const baseUrl = backendUrl.replace(/\/api\/?$/, "");

  const result: IArchivo[] = [];
  for (const item of rawList) {
    if (!item) continue;

    if (typeof item === "object" && item !== null) {
      const obj = item as Record<string, unknown>;
      const pathRelativo = String(obj.path_relativo || obj.path || obj.url || "");
      const nombreOriginal = String(
        obj.nombre_original || obj.nombre || basename(pathRelativo) || "archivo",
      );
      const extension = String(
        obj.extension || extractExtension(nombreOriginal) || "",
      );
      let url = String(obj.url || "");
      if (!url && pathRelativo) {
        url = `${baseUrl}/storage/${pathRelativo}`;
      } else if (
        url &&
        !url.startsWith("http://") &&
        !url.startsWith("https://") &&
        !url.startsWith("blob:")
      ) {
        url = `${baseUrl}/storage/${url}`;
      }
      if (pathRelativo || url) {
        result.push({
          nombre_original: nombreOriginal,
          extension,
          path_relativo: pathRelativo || url,
          url: url || pathRelativo,
        });
      }
    } else if (typeof item === "string" && item.trim().length > 0) {
      const pathStr = item.trim();
      const name = basename(pathStr);
      let url = pathStr;
      if (
        !url.startsWith("http://") &&
        !url.startsWith("https://") &&
        !url.startsWith("blob:")
      ) {
        url = `${baseUrl}/storage/${pathStr}`;
      }
      result.push({
        nombre_original: name,
        extension: extractExtension(name) || "",
        path_relativo: pathStr,
        url,
      });
    }
  }

  return result;
};

const extraerMensajeError = (err: unknown, fallback: string): string => {
  if (err && typeof err === "object" && "response" in err) {
    const axiosErr = err as { response?: { data?: { message?: string } } };
    if (axiosErr.response?.data?.message) {
      return axiosErr.response.data.message;
    }
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
};

export const useFormValorizacionCompra = ({
  opened,
  valorizacionEditar,
  onSuccess,
}: Props) => {
  const { notifySuccess, notifyError } = useNotify();

  const [loadingSubmit, setLoadingSubmit] = useState(false);
  const [loadingCatalogo, setLoadingCatalogo] = useState(false);
  const [loadingContactos, setLoadingContactos] = useState(false);

  // Form Fields
  const [idProveedor, setIdProveedor] = useState<number | null>(null);
  const [idContactoProveedor, setIdContactoProveedor] = useState<number | null>(null);
  const [idConcesion, setIdConcesion] = useState<number | null>(null);
  const [idCuentaBancaria, setIdCuentaBancaria] = useState<number | null>(null);
  const [idCuentaDetraccion, setIdCuentaDetraccion] = useState<number | null>(null);
  const [detalles, setDetalles] = useState<
    { req: REQ_ValorizacionDetalleItem; display: RES_ValorizacionCompraDetalle }[]
  >([]);
  const [anticipos, setAnticipos] = useState<REQ_ValorizacionAnticipoItem[]>([]);
  const [evidencias, setEvidencias] = useState<File[]>([]);
  const [evidenciasExistentes, setEvidenciasExistentes] = useState<IArchivo[]>([]);
  const [fechaHoraValorizacion, setFechaHoraValorizacion] = useState<string | null>(
    nowIsoDateTime(),
  );
  const [porcentajeIgv, setPorcentajeIgv] = useState<number>(18.0);
  const [porcentajeDetraccion, setPorcentajeDetraccion] = useState<number>(10.0);

  // Catalogs
  const [concesiones, setConcesiones] = useState<ConcesionItem[]>([]);
  const [contactosProveedor, setContactosProveedor] = useState<RES_ContactoProveedor[]>([]);
  const [cuentasBancarias, setCuentasBancarias] = useState<CuentaItem[]>([]);
  const [cuentasDetraccion, setCuentasDetraccion] = useState<CuentaItem[]>([]);
  const [anticiposCatalog, setAnticiposCatalog] = useState<AnticipoDisponibleItem[]>([]);

  // Modals state
  const [modalLoteOpened, setModalLoteOpened] = useState(false);
  const [modalAnticiposOpened, setModalAnticiposOpened] = useState(false);

  const prevIdProveedorRef = useRef<number | null>(null);
  const submittingRef = useRef<boolean>(false);

  const handleProveedorChange = (newId: number | null) => {
    if (newId === idProveedor) return;
    setIdProveedor(newId);
    if (!valorizacionEditar) {
      setDetalles([]);
      setAnticipos([]);
      setIdContactoProveedor(null);
      setIdConcesion(null);
      setIdCuentaBancaria(null);
      setIdCuentaDetraccion(null);
    }
  };

  useEffect(() => {
    if (!opened) {
      prevIdProveedorRef.current = null;
      return;
    }

    if (valorizacionEditar) {
      prevIdProveedorRef.current = valorizacionEditar.id_proveedor_minero;
      return;
    }

    if (
      prevIdProveedorRef.current !== null &&
      prevIdProveedorRef.current !== idProveedor
    ) {
      setDetalles([]);
      setAnticipos([]);
      setIdContactoProveedor(null);
      setIdConcesion(null);
      setIdCuentaBancaria(null);
      setIdCuentaDetraccion(null);
    }
    prevIdProveedorRef.current = idProveedor;
  }, [idProveedor, opened, valorizacionEditar]);

  // Cargar datos de edición si existen o reiniciar al abrir en modo creación
  useEffect(() => {
    if (!opened) return;

    if (valorizacionEditar) {
      setIdProveedor(valorizacionEditar.id_proveedor_minero);
      setIdContactoProveedor(valorizacionEditar.id_contacto_proveedor ?? null);
      setIdConcesion(valorizacionEditar.id_concesion);
      setIdCuentaBancaria(valorizacionEditar.id_cuenta_bancaria);
      setIdCuentaDetraccion(valorizacionEditar.id_cuenta_detraccion);

      setDetalles(
        valorizacionEditar.detalles.map((d) => ({
          req: {
            id_lote_mineral: d.id_lote_mineral,
            elemento_quimico: d.elemento_quimico,
            id_grupo_analisis: d.id_grupo_analisis ?? null,
            id_condicion_comercial: d.id_condicion_comercial,
            id_valor_elemento_quimico: d.id_valor_elemento_quimico ?? null,
            inter: d.inter,
            des_inter: d.des_inter,
            recuperacion: d.recuperacion,
            maquila: d.maquila,
            consumo: d.consumo,
            factor: d.factor,
            monto_penalidad: d.monto_penalidad ?? 0,
            monto_flete: d.monto_flete ?? 0,
            fecha_documento: d.fecha_documento ?? null,
          },
          display: d,
        })),
      );

      setAnticipos(
        valorizacionEditar.transacciones_anticipo.map((t) => ({
          id_anticipo_proveedor: t.id_anticipo_proveedor,
          monto_retirado: t.monto_retirado,
        })),
      );

      setEvidencias([]);
      setEvidenciasExistentes(mapEvidenciasToArchivos(valorizacionEditar.evidencias));

      setFechaHoraValorizacion(
        valorizacionEditar.fecha_hora_valorizacion ?? nowIsoDateTime(),
      );
      setPorcentajeIgv(
        valorizacionEditar.porcentaje_igv != null
          ? Number(valorizacionEditar.porcentaje_igv)
          : 18.0,
      );
      setPorcentajeDetraccion(
        valorizacionEditar.porcentaje_detraccion != null
          ? Number(valorizacionEditar.porcentaje_detraccion)
          : 10.0,
      );
    } else {
      setIdProveedor(null);
      setIdContactoProveedor(null);
      setIdConcesion(null);
      setIdCuentaBancaria(null);
      setIdCuentaDetraccion(null);
      setDetalles([]);
      setAnticipos([]);
      setEvidencias([]);
      setEvidenciasExistentes([]);
      setConcesiones([]);
      setContactosProveedor([]);
      setCuentasBancarias([]);
      setCuentasDetraccion([]);
      setAnticiposCatalog([]);
      setFechaHoraValorizacion(nowIsoDateTime());
      setPorcentajeIgv(18.0);
      setPorcentajeDetraccion(10.0);
    }
  }, [opened, valorizacionEditar]);

  const recargarConcesiones = useCallback(
    async (seleccionarId?: number) => {
      if (!idProveedor) return;
      try {
        const concRes = await AuxService.get_concesiones_proveedor(idProveedor);
        setConcesiones(concRes);
        if (seleccionarId) {
          setIdConcesion(seleccionarId);
        }
      } catch (err) {
        notifyError(
          extraerMensajeError(err, "Error al actualizar concesiones del proveedor"),
        );
      }
    },
    [idProveedor, notifyError],
  );

  const agregarContactoLocal = useCallback((contacto: RES_ContactoProveedor) => {
    setContactosProveedor((prev) => {
      const existe = prev.some((c) => c.id === contacto.id);
      return existe
        ? prev.map((c) => (c.id === contacto.id ? contacto : c))
        : [...prev, contacto];
    });
  }, []);

  const recargarCuentasBancarias = useCallback(async () => {
    if (!idProveedor) return;
    try {
      const ctasRes = await AuxService.get_cuentas_bancarias_proveedor(idProveedor);
      setCuentasBancarias(ctasRes.filter((c) => !c.es_para_detraccion));
      setCuentasDetraccion(ctasRes.filter((c) => c.es_para_detraccion));
    } catch (err) {
      notifyError(
        extraerMensajeError(err, "Error al actualizar cuentas bancarias del proveedor"),
      );
    }
  }, [idProveedor, notifyError]);

  // Cargar catálogos y contactos cuando cambia el proveedor seleccionado
  useEffect(() => {
    if (!idProveedor) {
      setConcesiones([]);
      setContactosProveedor([]);
      setCuentasBancarias([]);
      setCuentasDetraccion([]);
      setAnticiposCatalog([]);
      if (!valorizacionEditar) {
        setIdContactoProveedor(null);
        setIdConcesion(null);
        setIdCuentaBancaria(null);
        setIdCuentaDetraccion(null);
      }
      return;
    }

    let cancelado = false;

    const cargarCatalogos = async () => {
      setLoadingCatalogo(true);
      setLoadingContactos(true);
      try {
        const [concRes, ctasRes, antsRes, contactosRes] = await Promise.all([
          AuxService.get_concesiones_proveedor(idProveedor),
          AuxService.get_cuentas_bancarias_proveedor(idProveedor),
          AuxService.get_anticipos_proveedor(idProveedor).catch(() => []),
          AuxService.get_contactos_proveedor(idProveedor).catch(() => []),
        ]);

        if (cancelado) return;

        setConcesiones(concRes);
        setContactosProveedor(Array.isArray(contactosRes) ? contactosRes : []);

        const ordinarias = ctasRes.filter((c) => !c.es_para_detraccion);
        const detracciones = ctasRes.filter((c) => c.es_para_detraccion);

        setCuentasBancarias(ordinarias);
        setCuentasDetraccion(detracciones);
        setAnticiposCatalog(antsRes);

        if (valorizacionEditar) {
          setIdConcesion(valorizacionEditar.id_concesion);
          setIdContactoProveedor(valorizacionEditar.id_contacto_proveedor ?? null);
          setIdCuentaBancaria(valorizacionEditar.id_cuenta_bancaria);
          setIdCuentaDetraccion(valorizacionEditar.id_cuenta_detraccion);
        } else {
          if (concRes.length > 0) {
            setIdConcesion(concRes[0].id);
          }
          setIdCuentaBancaria(null);
          setIdCuentaDetraccion(null);
        }
      } catch (err) {
        if (!cancelado) {
          notifyError(
            extraerMensajeError(err, "Error al cargar catálogos del proveedor"),
          );
        }
      } finally {
        if (!cancelado) {
          setLoadingCatalogo(false);
          setLoadingContactos(false);
        }
      }
    };

    void cargarCatalogos();

    return () => {
      cancelado = true;
    };
  }, [idProveedor, notifyError, valorizacionEditar]);

  // Totales (según fórmula oficial: descuento = 0, penalidad y flete ya están dentro de PTN)
  const totalSubtotal = useMemo(() => {
    return detalles.reduce((acc, curr) => acc + Number(curr.display.subtotal || 0), 0);
  }, [detalles]);

  const todosSinValorComercial = useMemo(() => {
    return (
      detalles.length > 0 &&
      detalles.every(
        (d) =>
          d.display.con_valor_comercial === false ||
          (d.display.subtotal === 0 && d.display.precio_por_tonelada === 0),
      )
    );
  }, [detalles]);

  useEffect(() => {
    if (todosSinValorComercial && anticipos.length > 0) {
      setAnticipos([]);
    }
  }, [todosSinValorComercial, anticipos.length]);

  const totalAnticipos = useMemo(() => {
    return anticipos.reduce((acc, curr) => acc + curr.monto_retirado, 0);
  }, [anticipos]);

  const montoTransferencia = useMemo(() => {
    return Math.max(0, totalSubtotal - totalAnticipos);
  }, [totalSubtotal, totalAnticipos]);

  const tipoPago = useMemo(() => {
    if (totalAnticipos === 0) {
      return TipoPagoValorizacionCompra.Transferencia;
    }
    if (totalAnticipos >= totalSubtotal && totalSubtotal > 0) {
      return TipoPagoValorizacionCompra.Anticipo;
    }
    return TipoPagoValorizacionCompra.Mixto;
  }, [totalAnticipos, totalSubtotal]);

  const anticipoSaldoTransaccionMap = useMemo(() => {
    const map = new Map<number, number>();
    if (valorizacionEditar?.transacciones_anticipo) {
      valorizacionEditar.transacciones_anticipo.forEach((t) => {
        map.set(t.id_anticipo_proveedor, t.saldo_actual);
      });
    }
    return map;
  }, [valorizacionEditar]);

  const anticipoSaldoEfectivoMap = useMemo(() => {
    const map = new Map<number, number>();
    anticiposCatalog.forEach((a) => {
      const saldoTrans = anticipoSaldoTransaccionMap.get(a.id);
      map.set(a.id, saldoTrans !== undefined ? saldoTrans : a.saldo_actual);
    });
    return map;
  }, [anticiposCatalog, anticipoSaldoTransaccionMap]);

  const handleAgregarDetalle = (
    req: REQ_ValorizacionDetalleItem,
    display: RES_ValorizacionCompraDetalle,
  ) => {
    setDetalles((prev) => [...prev, { req, display }]);
  };

  const handleEliminarDetalle = (index: number) => {
    setDetalles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleEditarDetalle = (
    index: number,
    req: REQ_ValorizacionDetalleItem,
    display: RES_ValorizacionCompraDetalle,
  ) => {
    setDetalles((prev) =>
      prev.map((d, i) => (i === index ? { req, display } : d)),
    );
  };

  const handleConfirmarAnticipos = (items: REQ_ValorizacionAnticipoItem[]) => {
    setAnticipos(items);
  };

  const handleLimpiarAnticipos = () => {
    setAnticipos([]);
  };

  const concesionSeleccionada = useMemo(() => {
    if (!idConcesion) return null;
    return concesiones.find((c) => c.id === idConcesion) || null;
  }, [idConcesion, concesiones]);

  const contactoSeleccionado = useMemo(() => {
    if (!idContactoProveedor) return null;
    return contactosProveedor.find((c) => c.id === idContactoProveedor) || null;
  }, [idContactoProveedor, contactosProveedor]);

  const totalCuentasProveedor = cuentasBancarias.length + cuentasDetraccion.length;

  const validarFormulario = (): boolean => {
    if (!idProveedor) {
      notifyError("Debe seleccionar un proveedor");
      return false;
    }
    if (!idConcesion) {
      notifyError("Debe seleccionar una concesión");
      return false;
    }
    if (detalles.length === 0) {
      notifyError("Debe agregar al menos un lote a la valorización");
      return false;
    }

    const uniqueLots = new Set(detalles.map((d) => d.req.id_lote_mineral));
    if (
      uniqueLots.size > MAX_LOTES_POR_PROPUESTA ||
      detalles.length > MAX_ELEMENTOS_POR_PROPUESTA
    ) {
      notifyError(MENSAJE_MAX_LOTES);
      return false;
    }

    const excedeSaldo = anticipos.some((a) => {
      const saldoEfectivo = anticipoSaldoEfectivoMap.get(a.id_anticipo_proveedor);
      if (saldoEfectivo === undefined) return false;
      return a.monto_retirado > saldoEfectivo + 0.0001;
    });
    if (excedeSaldo) {
      notifyError("Algún anticipo excede su saldo disponible");
      return false;
    }

    return true;
  };

  const handleSubmit = async (motivoCustom?: string): Promise<boolean> => {
    if (submittingRef.current) {
      return false;
    }
    if (!validarFormulario()) {
      return false;
    }

    submittingRef.current = true;
    setLoadingSubmit(true);

    try {
      let valorizacionGuardada: RES_ValorizacionCompra | undefined;

      if (valorizacionEditar) {
        const res = await ValorizacionCompraService.editarValorizacion(valorizacionEditar.id, {
          id_contacto_proveedor: idContactoProveedor,
          id_concesion: idConcesion!,
          id_cuenta_bancaria: idCuentaBancaria,
          id_cuenta_detraccion: idCuentaDetraccion,
          tipo_pago: tipoPago,
          porcentaje_igv: porcentajeIgv,
          porcentaje_detraccion: porcentajeDetraccion,
          detalles: detalles.map((d) => d.req),
          anticipos,
          evidencias,
          evidencias_existentes: evidenciasExistentes,
          motivo_edicion:
            motivoCustom && motivoCustom.trim() ? motivoCustom.trim() : undefined,
          fecha_hora_valorizacion: fechaHoraValorizacion,
        });
        if (!res.success) {
          notifyError(res.message || "Error al actualizar la valorización");
          return false;
        }
        valorizacionGuardada = res.data ?? undefined;
        notifySuccess("Propuesta de valorización actualizada correctamente");
      } else {
        const res = await ValorizacionCompraService.crearValorizacion({
          id_proveedor_minero: idProveedor!,
          id_contacto_proveedor: idContactoProveedor,
          id_concesion: idConcesion!,
          id_cuenta_bancaria: idCuentaBancaria,
          id_cuenta_detraccion: idCuentaDetraccion,
          tipo_pago: tipoPago,
          porcentaje_igv: porcentajeIgv,
          porcentaje_detraccion: porcentajeDetraccion,
          detalles: detalles.map((d) => d.req),
          anticipos,
          evidencias,
          fecha_hora_valorizacion: fechaHoraValorizacion,
        });
        if (!res.success) {
          notifyError(res.message || "Error al crear la valorización");
          return false;
        }
        valorizacionGuardada = res.data ?? undefined;
        notifySuccess("Propuesta de valorización creada correctamente");
      }

      onSuccess(valorizacionGuardada);
      return true;
    } catch (err) {
      notifyError(extraerMensajeError(err, "Error al guardar la valorización"));
      return false;
    } finally {
      submittingRef.current = false;
      setLoadingSubmit(false);
    }
  };

  return {
    loadingSubmit,
    loadingCatalogo,
    loadingContactos,
    idProveedor,
    setIdProveedor: handleProveedorChange,
    idContactoProveedor,
    setIdContactoProveedor,
    contactosProveedor,
    contactoSeleccionado,
    idConcesion,
    setIdConcesion,
    idCuentaBancaria,
    setIdCuentaBancaria,
    idCuentaDetraccion,
    setIdCuentaDetraccion,
    detalles,
    anticipos,
    concesiones,
    cuentasBancarias,
    cuentasDetraccion,
    totalCuentasProveedor,
    recargarConcesiones,
    agregarContactoLocal,
    recargarCuentasBancarias,
    anticiposCatalog,
    anticipoSaldoEfectivoMap,
    anticipoSaldoTransaccionMap,
    concesionSeleccionada,
    totalSubtotal,
    todosSinValorComercial,
    totalAnticipos,
    evidencias,
    setEvidencias,
    evidenciasExistentes,
    setEvidenciasExistentes,
    fechaHoraValorizacion,
    setFechaHoraValorizacion,
    porcentajeIgv,
    setPorcentajeIgv,
    porcentajeDetraccion,
    setPorcentajeDetraccion,
    montoTransferencia,
    tipoPago,
    modalLoteOpened,
    setModalLoteOpened,
    modalAnticiposOpened,
    setModalAnticiposOpened,
    handleAgregarDetalle,
    handleEditarDetalle,
    handleEliminarDetalle,
    handleConfirmarAnticipos,
    handleLimpiarAnticipos,
    validarFormulario,
    handleSubmit,
  };
};
