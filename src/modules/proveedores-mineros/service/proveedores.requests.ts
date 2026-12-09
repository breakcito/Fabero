import { TipoEntidad } from "../../../shared/enums/_generic/tipo-entidad";
import { Moneda } from "../../../shared/enums/_generic/moneda";
import { z } from "zod";

export const Schema_CrearProveedor = z
  .object({
    tipo_entidad: z.nativeEnum(TipoEntidad),
    dni: z.string().optional().nullable(),
    ruc: z.string().optional().nullable(),
    razon_social: z.string().min(3, "La razón social o nombre es muy corto"),
    direccion: z.string().optional().nullable(),
    telefono: z.string().optional().nullable(),
    correo: z.email("Correo no válido").optional().or(z.literal("")),
    origen_guias: z.string().max(512).optional().nullable(),
    destino_guias: z.string().max(512).optional().nullable(),
  })
  .superRefine((data, ctx) => {
    if (data.tipo_entidad === TipoEntidad.Natural) {
      if (!data.dni || !/^\d{8}$/.test(data.dni)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "El DNI debe tener exactamente 8 dígitos",
          path: ["dni"],
        });
      }
    } else {
      if (!data.ruc || !/^(10|20)\d{9}$/.test(data.ruc)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            "El RUC debe tener 11 dígitos y comenzar con 10 o 20",
          path: ["ruc"],
        });
      }
    }
  });

export type CrearProveedorRequest = z.infer<typeof Schema_CrearProveedor>;

export const Schema_CrearCuentaBancaria = z.object({
  id_proveedor: z.number().min(1, "Seleccione un proveedor"),
  id_banco: z.number().min(1, "Seleccione un banco válido"),
  moneda: z.nativeEnum(Moneda),
  numero_cuenta: z.string().min(1, "El número de cuenta es requerido"),
  cci: z.string().optional().nullable(),
  es_para_detraccion: z.number(), // 1 o 0
});
export type CrearCuentaBancariaRequest = z.infer<
  typeof Schema_CrearCuentaBancaria
>;

export const Schema_EditarCuentaBancaria = z.object({
  id_banco: z.number().min(1, "Seleccione un banco válido"),
  moneda: z.nativeEnum(Moneda),
  numero_cuenta: z.string().min(1, "El número de cuenta es requerido"),
  cci: z.string().optional().nullable(),
  es_para_detraccion: z.number(), // 1 o 0
});
export type EditarCuentaBancariaRequest = z.infer<
  typeof Schema_EditarCuentaBancaria
>;

export const Schema_CrearContactoProveedor = z.object({
  id_proveedor: z.number().min(1, "Seleccione un proveedor"),
  nombre_completo: z.string().min(3, "El nombre completo es muy corto"),
  dni: z.string().max(20).optional().nullable(),
  telefono: z.string().max(30).optional().nullable(),
  correo: z.email("Correo no válido").optional().or(z.literal("")),
});
export type CrearContactoProveedorRequest = z.infer<
  typeof Schema_CrearContactoProveedor
>;

export const Schema_EditarContactoProveedor = z.object({
  nombre_completo: z.string().min(3, "El nombre completo es muy corto"),
  dni: z.string().max(20).optional().nullable(),
  telefono: z.string().max(30).optional().nullable(),
  correo: z.email("Correo no válido").optional().or(z.literal("")),
});
export type EditarContactoProveedorRequest = z.infer<
  typeof Schema_EditarContactoProveedor
>;

export const Schema_CrearPuntoPartida = z.object({
  id_proveedor: z.number().min(1, "Seleccione un proveedor"),
  id_departamento: z.number().min(1, "Seleccione un departamento"),
  id_provincia: z.number().min(1, "Seleccione una provincia"),
  id_distrito: z.number().min(1, "Seleccione un distrito"),
  direccion: z.string().trim().min(3, "La dirección debe tener al menos 3 caracteres").max(500, "La dirección es demasiado larga"),
});
export type CrearPuntoPartidaRequest = z.infer<typeof Schema_CrearPuntoPartida>;

export const Schema_EditarPuntoPartida = z.object({
  id_departamento: z.number().min(1, "Seleccione un departamento"),
  id_provincia: z.number().min(1, "Seleccione una provincia"),
  id_distrito: z.number().min(1, "Seleccione un distrito"),
  direccion: z.string().trim().min(3, "La dirección debe tener al menos 3 caracteres").max(500, "La dirección es demasiado larga"),
});
export type EditarPuntoPartidaRequest = z.infer<typeof Schema_EditarPuntoPartida>;
