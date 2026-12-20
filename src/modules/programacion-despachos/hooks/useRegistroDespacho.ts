import { useCallback, useState } from "react";
import { ProgramacionDespachosService } from "../service/programacion-despachos.service";
import type { CrearDespachoRequest } from "../service/programacion-despachos.requests";
import type { DespachoDetalle } from "../service/programacion-despachos.responses";
import { useNotify } from "../../../hooks/useNotify";

interface ItemForm {
  uid: number;
  id_lote_mineral: number | null;
  id_blending: number | null;
  peso_tomado: number;
  peso_maximo: number | null;
  codigo_preliminar: string;
}

const initialItems = (): ItemForm[] => [];

export const useRegistroDespacho = (
  onSuccess: (despacho: DespachoDetalle) => void,
) => {
  const { notifySuccess, notifyError } = useNotify();
  const [idCliente, setIdCliente] = useState<number | null>(null);
  const [idPuntoDestino, setIdPuntoDestino] = useState<number | null>(null);
  const [idEmpresa, setIdEmpresa] = useState<number | null>(null);
  const [items, setItems] = useState<ItemForm[]>(initialItems());
  const [loading, setLoading] = useState(false);

  const agregarItem = useCallback(() => {
    setItems((prev) => [
      ...prev,
      {
        uid: Date.now() + Math.random(),
        id_lote_mineral: null,
        id_blending: null,
        peso_tomado: 0,
        peso_maximo: null,
        codigo_preliminar: "",
      },
    ]);
  }, []);

  const eliminarItem = useCallback((uid: number) => {
    setItems((prev) => prev.filter((it) => it.uid !== uid));
  }, []);

  const actualizarItem = useCallback(
    (uid: number, patch: Partial<Omit<ItemForm, "uid">>) => {
      setItems((prev) =>
        prev.map((it) => (it.uid === uid ? { ...it, ...patch } : it)),
      );
    },
    [],
  );

  const reset = useCallback(() => {
    setIdCliente(null);
    setIdPuntoDestino(null);
    setIdEmpresa(null);
    setItems([]);
  }, []);

  const submit = useCallback(async (): Promise<boolean> => {
    if (loading) {
      return false;
    }

    if (!idCliente) {
      notifyError("Debe seleccionar el cliente.");
      return false;
    }

    if (idEmpresa === null) {
      notifyError("Debe seleccionar la empresa.");
      return false;
    }

    if (items.length === 0) {
      notifyError("Debe agregar al menos un item al despacho.");
      return false;
    }

    const payloadDetalles = items
      .filter((it) => (it.id_lote_mineral ?? null) || (it.id_blending ?? null))
      .map((it) => {
        const cp = it.codigo_preliminar.trim();
        return {
          id_lote_mineral: it.id_lote_mineral,
          id_blending: it.id_blending,
          peso_tomado: it.peso_maximo ?? it.peso_tomado,
          codigo_preliminar: cp === "" ? null : cp,
        };
      });

    if (payloadDetalles.length === 0) {
      notifyError("Cada item debe tener un lote o blending asignado.");
      return false;
    }

    const sinPeso = payloadDetalles.filter((d) => d.peso_tomado <= 0);
    if (sinPeso.length > 0) {
      notifyError("Todos los items deben tener un peso neto válido mayor a 0.");
      return false;
    }

    const cpInvalidos = payloadDetalles.filter(
      (d) => d.codigo_preliminar !== null && d.codigo_preliminar.length > 20,
    );
    if (cpInvalidos.length > 0) {
      notifyError(
        `El código preliminar no puede superar 20 caracteres (${cpInvalidos.length} item(s) exceden el límite).`,
      );
      return false;
    }

    const payload: CrearDespachoRequest = {
      id_cliente: idCliente,
      id_punto_destino: idPuntoDestino,
      id_empresa: idEmpresa,
      detalles: payloadDetalles,
    };

    setLoading(true);
    try {
      const nuevo = await ProgramacionDespachosService.crearDespacho(payload);
      notifySuccess("Despacho registrado correctamente");
      onSuccess(nuevo);
      reset();
      return true;
    } catch (e) {
      console.error(e);
      notifyError("Error al registrar el despacho");
      return false;
    } finally {
      setLoading(false);
    }
  }, [loading, idCliente, idPuntoDestino, idEmpresa, items, notifyError, notifySuccess, onSuccess, reset]);

  return {
    idCliente,
    setIdCliente,
    idPuntoDestino,
    setIdPuntoDestino,
    idEmpresa,
    setIdEmpresa,
    items,
    agregarItem,
    eliminarItem,
    actualizarItem,
    submit,
    reset,
    loading,
  };
};
