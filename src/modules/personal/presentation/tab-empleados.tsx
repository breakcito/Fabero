import {
  Group,
  Text,
  Badge,
  Avatar,
  FileButton,
  Stack,
  Loader,
  ActionIcon,
  Tooltip,
} from "@mantine/core";
import {
  PencilSquareIcon,
  BuildingOfficeIcon,
} from "@heroicons/react/24/outline";
import { type DataTableColumn } from "mantine-datatable";

import { useEmpleados } from "../hooks/useEmpleados";
import type { RES_EmpleadoResumen } from "../service/empleados.responses";
import { useNotify } from "../../../hooks/useNotify";

import { CompanyGroupCard } from "./empleados-components/company-group-card";

interface TabEmpleadosProps {
  controller: ReturnType<typeof useEmpleados>;
  onEditar: (empleado: RES_EmpleadoResumen) => void;
}

export const TabEmpleados = ({ controller, onEditar }: TabEmpleadosProps) => {
  const { notifySuccess, notifyError } = useNotify();

  const { loading, groupedByCompany, actualizarFoto, idActualizandoFoto } =
    controller;

  const handleUpdateFoto = async (id: number, file: File | null) => {
    if (!file) return;
    const ok = await actualizarFoto(id, file);
    if (ok) {
      notifySuccess("Foto de perfil actualizada correctamente");
    } else {
      notifyError("No se pudo actualizar la foto de perfil");
    }
  };

  const columns: DataTableColumn<RES_EmpleadoResumen>[] = [
    {
      accessor: "index",
      title: "#",
      textAlign: "center",
      width: 50,
      render: (_, index) => index + 1,
    },
    {
      accessor: "empleado",
      title: "Empleado",
      width: 300,
      render: (r) => {
        const isUpdatingFoto = r.id_empleado === idActualizandoFoto;
        return (
          <Group gap="sm">
            <div className="relative group overflow-hidden rounded-full w-10 h-10 border border-zinc-800">
              {isUpdatingFoto && (
                <div className="absolute inset-0 bg-black/60 flex items-center justify-center rounded-full z-10">
                  <Loader size="xs" color="indigo" />
                </div>
              )}
              <FileButton
                onChange={(file) => handleUpdateFoto(r.id_empleado, file)}
                accept="image/png,image/jpeg,image/jpg"
                disabled={isUpdatingFoto}
              >
                {(props) => (
                  <div
                    {...props}
                    className={`w-full h-full cursor-pointer ${isUpdatingFoto ? "pointer-events-none" : ""}`}
                  >
                    <Avatar
                      src={r.path_foto}
                      radius="xl"
                      color="indigo"
                      variant="light"
                      className="w-full h-full"
                    >
                      {`${r.nombre?.[0] ?? ""}${r.apellido?.[0] ?? ""}`}
                    </Avatar>
                    {!isUpdatingFoto && (
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <PencilSquareIcon className="w-4 h-4 text-white" />
                      </div>
                    )}
                  </div>
                )}
              </FileButton>
            </div>
            <Text size="sm" fw={500} className="text-zinc-200">
              {[r.nombre, r.apellido].filter(Boolean).join(" ")}
            </Text>
          </Group>
        );
      },
    },
    {
      accessor: "dni",
      title: "DNI",
      width: 150,
      render: (r) => (
        <Text size="xs" fw={600} className="text-white font-mono">
          {r.dni || "---"}
        </Text>
      ),
    },
    {
      accessor: "area",
      title: "Área",
      width: 190,
      render: (r) =>
        r.area ? (
          <Badge
            variant="light"
            color="indigo"
            radius="sm"
            size="md"
            className="font-medium w-fit"
          >
            {r.area}
          </Badge>
        ) : (
          <Text size="sm" className="text-zinc-500">
            ---
          </Text>
        ),
    },
    {
      accessor: "cargo",
      title: "Cargo",
      width: 200,
      render: (r) => (
        <Text size="sm" fw={700} className="text-zinc-100 leading-tight">
          {r.cargo || "---"}
        </Text>
      ),
    },
    {
      accessor: "estado",
      title: "Estado",
      textAlign: "center",
      width: 110,
      render: (r) => (
        <Badge
          variant="light"
          color={r.estado === "Activo" ? "green" : "gray"}
          radius="md"
        >
          {r.estado}
        </Badge>
      ),
    },
    {
      accessor: "acciones",
      title: "Acciones",
      textAlign: "center",
      width: 100,
      render: (r) => (
        <Tooltip label="Editar empleado" withArrow>
          <ActionIcon
            variant="light"
            color="indigo"
            size="md"
            radius="lg"
            onClick={() => onEditar(r)}
            disabled={loading}
          >
            <PencilSquareIcon className="w-4 h-4" />
          </ActionIcon>
        </Tooltip>
      ),
    },
  ];

  return (
    <Stack gap="xl">
      {loading ? (
        <Stack align="center" gap="md" py={100}>
          <div className="relative">
            <div className="w-16 h-16 rounded-full border-4 border-indigo-500/20 border-t-indigo-500 animate-spin" />
            <BuildingOfficeIcon className="w-6 h-6 text-indigo-400 absolute inset-0 m-auto animate-pulse" />
          </div>
          <Text
            size="xs"
            fw={900}
            className="uppercase tracking-[0.3em] text-zinc-500"
          >
            Consultando Personal...
          </Text>
        </Stack>
      ) : groupedByCompany.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-20 border border-dashed border-zinc-800 rounded-[32px] bg-zinc-900/10 backdrop-blur-sm">
          <BuildingOfficeIcon className="w-12 h-12 text-zinc-700 mb-4" />
          <Text
            size="sm"
            fw={700}
            className="text-zinc-400 uppercase tracking-widest"
          >
            Sin resultados
          </Text>
          <Text size="xs" c="dimmed" className="mt-1">
            No se encontraron empleados para los filtros aplicados.
          </Text>
        </div>
      ) : (
        groupedByCompany.map((group) => {
          const empleadosOrdenados = group.empleados
            .filter((e) => e.id_empleado !== 1)
            .sort((a, b) => {
              const areaA = a.area ?? "";
              const areaB = b.area ?? "";
              const porArea = areaA.localeCompare(areaB, "es", {
                sensitivity: "base",
              });
              if (porArea !== 0) return porArea;

              const porNombre = (a.nombre ?? "").localeCompare(
                b.nombre ?? "",
                "es",
                { sensitivity: "base" },
              );
              if (porNombre !== 0) return porNombre;

              return (a.apellido ?? "").localeCompare(b.apellido ?? "", "es", {
                sensitivity: "base",
              });
            });

          return (
            <CompanyGroupCard
              key={group.id}
              nombre={group.nombre}
              empleados={empleadosOrdenados}
              columns={columns}
              loading={loading}
            />
          );
        })
      )}
    </Stack>
  );
};
