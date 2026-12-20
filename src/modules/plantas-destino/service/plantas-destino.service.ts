import { api } from "../../../service/_api";
import { EstadoBase } from "../../../shared/enums/_generic/estado-base";
import type {
  CrearPlantaDestinoRequest,
  CrearCuentaPlantaRequest,
  EditarCuentaPlantaRequest,
  CrearPuntoLlegadaRequest,
  EditarPuntoLlegadaRequest,
} from "./plantas-destino.requests";
import type {
  PlantaDestinoResponse,
  CuentaBancariaPlantaResponse,
  RES_PuntoLlegadaCliente,
} from "./plantas-destino.responses";

export const PlantasDestinoService = {
  getPlantas: async (
    paraVentaMineral?: boolean,
  ): Promise<PlantaDestinoResponse[]> => {
    const { data } = await api.get("/plantas-destino", {
      params:
        paraVentaMineral !== undefined
          ? { para_venta_mineral: paraVentaMineral ? 1 : 0 }
          : undefined,
    });
    return data.data;
  },
  crearPlanta: async (
    payload: CrearPlantaDestinoRequest,
  ): Promise<PlantaDestinoResponse> => {
    const { data } = await api.post("/plantas-destino", payload);
    return data.data;
  },
  editarPlanta: async (
    id: number,
    payload: CrearPlantaDestinoRequest,
  ): Promise<PlantaDestinoResponse> => {
    const { data } = await api.put(`/plantas-destino/${id}`, payload);
    return data.data;
  },
  cambiarEstadoPlanta: async (
    id: number,
    estado: EstadoBase,
  ): Promise<PlantaDestinoResponse> => {
    const { data } = await api.patch(`/plantas-destino/${id}/estado`, { estado });
    return data.data;
  },

  /* Cuentas Bancarias */
  getCuentasBancarias: async (
    idPlanta: number,
  ): Promise<CuentaBancariaPlantaResponse[]> => {
    const { data } = await api.get(`/plantas-destino/cuentas-bancarias/${idPlanta}`);
    return data.data;
  },
  crearCuentaBancaria: async (
    payload: CrearCuentaPlantaRequest,
  ): Promise<CuentaBancariaPlantaResponse> => {
    const { data } = await api.post("/plantas-destino/cuentas-bancarias", payload);
    return data.data;
  },
  editarCuentaBancaria: async (
    id: number,
    payload: EditarCuentaPlantaRequest,
  ): Promise<CuentaBancariaPlantaResponse> => {
    const { data } = await api.put(`/plantas-destino/cuentas-bancarias/${id}`, payload);
    return data.data;
  },
  cambiarEstadoCuentaBancaria: async (
    id: number,
    estado: EstadoBase,
  ): Promise<CuentaBancariaPlantaResponse> => {
    const { data } = await api.patch(`/plantas-destino/cuentas-bancarias/${id}/estado`, { estado });
    return data.data;
  },

  /* Puntos de Llegada */
  getPuntosLlegada: async (
    idCliente: number,
  ): Promise<RES_PuntoLlegadaCliente[]> => {
    const { data } = await api.get(`/plantas-destino/${idCliente}/puntos-llegada`);
    return data.data;
  },
  crearPuntoLlegada: async (
    payload: CrearPuntoLlegadaRequest,
  ): Promise<RES_PuntoLlegadaCliente> => {
    const { data } = await api.post("/plantas-destino/puntos-llegada", payload);
    return data.data;
  },
  editarPuntoLlegada: async (
    id: number,
    payload: EditarPuntoLlegadaRequest,
  ): Promise<RES_PuntoLlegadaCliente> => {
    const { data } = await api.put(`/plantas-destino/puntos-llegada/${id}`, payload);
    return data.data;
  },
  cambiarEstadoPuntoLlegada: async (
    id: number,
    estado: EstadoBase,
  ): Promise<RES_PuntoLlegadaCliente> => {
    const { data } = await api.patch(`/plantas-destino/puntos-llegada/${id}/estado`, {
      estado,
    });
    return data.data;
  },
};
