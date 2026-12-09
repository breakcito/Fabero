import { useState, useEffect } from "react";
import { PlantasDestinoService } from "../service/plantas-destino.service";
import { AuxService } from "../../../service/auxiliar.service";
import { useNotify } from "../../../hooks/useNotify";
import {
  Schema_CrearPuntoLlegada,
  Schema_EditarPuntoLlegada,
} from "../service/plantas-destino.requests";
import type { RES_PuntoLlegadaCliente } from "../service/plantas-destino.responses";
import type {
  RES_Departamento,
  RES_Provincia,
  RES_Distrito,
} from "../../sucursales/service/sucursales.responses";

interface PayloadPuntoLlegada {
  id_departamento: number;
  id_provincia: number;
  id_distrito: number;
  direccion: string;
}

const payloadVacio: PayloadPuntoLlegada = {
  id_departamento: 0,
  id_provincia: 0,
  id_distrito: 0,
  direccion: "",
};

export const useRegistroPuntoLlegada = (
  onSuccess: (punto: RES_PuntoLlegadaCliente) => void,
  idCliente: number,
  punto?: RES_PuntoLlegadaCliente | null,
) => {
  const { notifySuccess, notifyError } = useNotify();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [departamentos, setDepartamentos] = useState<RES_Departamento[]>([]);
  const [provincias, setProvincias] = useState<RES_Provincia[]>([]);
  const [distritos, setDistritos] = useState<RES_Distrito[]>([]);

  const [loadingDepartamentos, setLoadingDepartamentos] = useState(false);
  const [loadingProvincias, setLoadingProvincias] = useState(false);
  const [loadingDistritos, setLoadingDistritos] = useState(false);

  const [payload, setPayload] = useState<PayloadPuntoLlegada>({
    id_departamento: punto?.id_departamento ?? 0,
    id_provincia: punto?.id_provincia ?? 0,
    id_distrito: punto?.id_distrito ?? 0,
    direccion: punto?.direccion ?? "",
  });

  useEffect(() => {
    const cargarUbigeo = async () => {
      setLoadingDepartamentos(true);
      try {
        const depRes = await AuxService.get_departamentos();
        if (depRes.success) {
          setDepartamentos(depRes.data);
        }
      } catch (err) {
        console.error(err);
        notifyError("Error al cargar los departamentos");
      } finally {
        setLoadingDepartamentos(false);
      }

      if (punto?.id_departamento) {
        setLoadingProvincias(true);
        try {
          const provRes = await AuxService.get_provincias(punto.id_departamento);
          if (provRes.success) {
            setProvincias(provRes.data);
          }
        } catch (err) {
          console.error(err);
          notifyError("Error al cargar las provincias");
        } finally {
          setLoadingProvincias(false);
        }
      }

      if (punto?.id_provincia) {
        setLoadingDistritos(true);
        try {
          const distRes = await AuxService.get_distritos(punto.id_provincia);
          if (distRes.success) {
            setDistritos(distRes.data);
          }
        } catch (err) {
          console.error(err);
          notifyError("Error al cargar los distritos");
        } finally {
          setLoadingDistritos(false);
        }
      }
    };

    cargarUbigeo();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [punto?.id]);

  const setField = <K extends keyof PayloadPuntoLlegada>(
    field: K,
    value: PayloadPuntoLlegada[K],
  ) => {
    setPayload((prev) => ({ ...prev, [field]: value }));
    if (error) setError(null);
  };

  const handleDepartamentoChange = async (idDepartamento: number) => {
    setPayload((prev) => ({
      ...prev,
      id_departamento: idDepartamento,
      id_provincia: 0,
      id_distrito: 0,
    }));
    setProvincias([]);
    setDistritos([]);
    if (error) setError(null);

    if (idDepartamento > 0) {
      setLoadingProvincias(true);
      try {
        const res = await AuxService.get_provincias(idDepartamento);
        if (res.success) {
          setProvincias(res.data);
        }
      } catch (err) {
        console.error(err);
        notifyError("Error al cargar las provincias");
      } finally {
        setLoadingProvincias(false);
      }
    }
  };

  const handleProvinciaChange = async (idProvincia: number) => {
    setPayload((prev) => ({
      ...prev,
      id_provincia: idProvincia,
      id_distrito: 0,
    }));
    setDistritos([]);
    if (error) setError(null);

    if (idProvincia > 0) {
      setLoadingDistritos(true);
      try {
        const res = await AuxService.get_distritos(idProvincia);
        if (res.success) {
          setDistritos(res.data);
        }
      } catch (err) {
        console.error(err);
        notifyError("Error al cargar los distritos");
      } finally {
        setLoadingDistritos(false);
      }
    }
  };

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (punto) {
      const validacion = Schema_EditarPuntoLlegada.safeParse(payload);
      if (!validacion.success) {
        setError(validacion.error.issues[0].message);
        return;
      }

      setLoading(true);
      try {
        const actualizado = await PlantasDestinoService.editarPuntoLlegada(
          punto.id,
          validacion.data,
        );
        notifySuccess("Punto de llegada actualizado correctamente");
        onSuccess(actualizado);
      } catch (err) {
        console.error(err);
        notifyError("Ocurrió un error al actualizar el punto de llegada");
      } finally {
        setLoading(false);
      }
      return;
    }

    const validacion = Schema_CrearPuntoLlegada.safeParse({
      ...payload,
      id_cliente: idCliente,
    });
    if (!validacion.success) {
      setError(validacion.error.issues[0].message);
      return;
    }

    setLoading(true);
    try {
      const creado = await PlantasDestinoService.crearPuntoLlegada(
        validacion.data,
      );
      notifySuccess("Punto de llegada registrado correctamente");
      setPayload(payloadVacio);
      setProvincias([]);
      setDistritos([]);
      onSuccess(creado);
    } catch (err) {
      console.error(err);
      notifyError("Ocurrió un error al registrar el punto de llegada");
    } finally {
      setLoading(false);
    }
  };

  return {
    payload,
    setField,
    handleDepartamentoChange,
    handleProvinciaChange,
    submit,
    loading,
    error,
    departamentos,
    provincias,
    distritos,
    loadingDepartamentos,
    loadingProvincias,
    loadingDistritos,
  };
};
