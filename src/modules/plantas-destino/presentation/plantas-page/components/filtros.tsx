import { Button, Select, TextInput } from "@mantine/core";
import { IconPlus, IconSearch } from "@tabler/icons-react";
import type { FiltroParaVentaMineral } from "../../../hooks/usePlantasDestino";

interface Props {
  onOpenRegistro: () => void;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  filtroTipo: FiltroParaVentaMineral;
  setFiltroTipo: (val: FiltroParaVentaMineral) => void;
}

const OPCIONES_TIPO_CLIENTE: { value: FiltroParaVentaMineral; label: string }[] = [
  { value: "todos", label: "Todos" },
  { value: "con_venta", label: "Con venta de mineral" },
  { value: "sin_venta", label: "Sin venta de mineral" },
];

export const Filtros = ({
  onOpenRegistro,
  searchQuery,
  setSearchQuery,
  filtroTipo,
  setFiltroTipo,
}: Props) => {
  return (
    <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-end justify-between">
      <div className="flex flex-col sm:flex-row gap-3 flex-1 w-full">
        <TextInput
          label="Buscar Cliente"
          placeholder="Buscar por razón social o RUC..."
          leftSection={<IconSearch size={16} className="text-zinc-400" />}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          radius="lg"
          size="xs"
          className="flex-1 min-w-64"
          classNames={{
            label: "text-zinc-400 text-xs font-semibold mb-1 ml-1",
            input:
              "bg-zinc-900/50 border-zinc-800 focus:border-zinc-300 focus:ring-1 focus:ring-zinc-300 text-white placeholder:text-zinc-500 transition-all",
          }}
        />
        <Select
          label="Venta de mineral"
          placeholder="Seleccione"
          value={filtroTipo}
          onChange={(val) =>
            setFiltroTipo((val as FiltroParaVentaMineral | null) ?? "todos")
          }
          data={OPCIONES_TIPO_CLIENTE}
          allowDeselect={false}
          radius="lg"
          size="xs"
          className="w-full sm:w-48"
          classNames={{
            label: "text-zinc-400 text-xs font-semibold mb-1 ml-1",
            input:
              "bg-zinc-900/50 border-zinc-800 focus:border-zinc-300 focus:ring-1 focus:ring-zinc-300 text-white placeholder:text-zinc-500 transition-all",
          }}
        />
      </div>
      <Button
        leftSection={<IconPlus size={16} />}
        radius="lg"
        size="xs"
        className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-900/20 shrink-0 px-6 font-semibold"
        onClick={onOpenRegistro}
      >
        Nuevo Cliente
      </Button>
    </div>
  );
};
