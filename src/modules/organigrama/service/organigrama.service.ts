import { api } from "../../../service/_api";
import type { IRespuesta } from "../../../shared/interfaces/_response";
import type {
  DTO_RegistroArea,
  DTO_RegistroCargo,
} from "./organigrama.requests";
import type { RES_Area, RES_Cargo } from "./organigrama.responses";

const PATH = "/organigrama";

export const OrganigramaService = {
  // ÁREAS
  get_areas: async (con_cargos?: boolean): Promise<IRespuesta<RES_Area[]>> => {
    const { data } = await api.get(`${PATH}/areas`, {
      params: con_cargos ? { con_cargos: true } : undefined,
    });
    return data;
  },

  crear_area: async (dto: DTO_RegistroArea): Promise<IRespuesta<RES_Area>> => {
    const { data } = await api.post(`${PATH}/areas`, dto);
    return data;
  },

  editar_area: async (
    id_area: number,
    dto: DTO_RegistroArea,
  ): Promise<IRespuesta<RES_Area>> => {
    const { data } = await api.put(`${PATH}/areas/${id_area}`, dto);
    return data;
  },

  // CARGOS
  get_cargos: async (id_area: number): Promise<IRespuesta<RES_Cargo[]>> => {
    const { data } = await api.get(`${PATH}/cargos/${id_area}`);
    return data;
  },

  crear_cargo: async (
    dto: DTO_RegistroCargo,
  ): Promise<IRespuesta<RES_Cargo>> => {
    const { data } = await api.post(`${PATH}/cargos`, dto);
    return data;
  },

  cambiar_estado_cargo: async (id_cargo: number): Promise<IRespuesta<null>> => {
    const { data } = await api.patch(`${PATH}/cargos/${id_cargo}/estado`);
    return data;
  },

  editar_cargo: async (
    id_cargo: number,
    dto: DTO_RegistroCargo,
  ): Promise<IRespuesta<RES_Cargo>> => {
    const { data } = await api.put(`${PATH}/cargos/${id_cargo}`, dto);
    return data;
  },

  actualizar_area_cargo: async (
    id_cargo: number,
    id_area: number,
  ): Promise<IRespuesta<RES_Cargo>> => {
    const { data } = await api.patch(`${PATH}/cargos/${id_cargo}/area`, {
      id_area,
    });
    return data;
  },
};
