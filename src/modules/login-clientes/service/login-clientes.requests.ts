import { z } from "zod";

export const Schema_LoginClientes = z.object({
  username: z.string().min(1, "El usuario es obligatorio"),
  password: z.string().min(1, "La contraseña es obligatoria"),
});

export type DTO_LoginClientes = z.infer<typeof Schema_LoginClientes>;
