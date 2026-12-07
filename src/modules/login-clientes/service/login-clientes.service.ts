import { api } from "../../../service/_api";
import type { IRespuesta } from "../../../shared/interfaces/_response";
import type { RES_Login } from "../../login/service/login.responses";
import type { DTO_LoginClientes } from "./login-clientes.requests";

export class LoginClientesService {
  private static PATH = "/login/clientes";

  public static login = async (
    dto: DTO_LoginClientes,
  ): Promise<IRespuesta<RES_Login>> => {
    const { data } = await api.post(`${this.PATH}`, dto);
    return data;
  };
}
