import { ActionIcon, Badge, Box, Button, Group, Paper, Text, Tooltip } from "@mantine/core";
import {
  IconCalendar,
  IconFlask,
  IconPencil,
  IconPlus,
  IconTrash,
  IconTruckDelivery,
} from "@tabler/icons-react";
import { ElementoQuimicoValorizacion } from "../../../../shared/enums/_generic/elemento-quimico-valorizacion";
import type { RES_ValorizacionCompraDetalle } from "../../service/valorizacion-compra.responses";
import { fmtFechaCorta } from "../utils/valorizacion-calculo.utils";
import { fmtMonedaUsd } from "../utils/valorizacion-grupo.utils";

export interface DetalleConIndice {
  item: RES_ValorizacionCompraDetalle;
  index: number;
}

export interface GrupoLoteDesglose {
  idLoteMineral: number;
  correlativo: string;
  grr: string | null;
  grt: string | null;
  loteCreatedAt: string | null;
  loteFechaMuestreo: string | null;
  fechaIngreso: string | null;
  conValorComercial: boolean | null | undefined;
  tmhKg: number;
  leyHumedad: number;
  tmsKg: number;
  items: DetalleConIndice[];
}

export function agruparDetallesPorLote(
  detalles: RES_ValorizacionCompraDetalle[],
): GrupoLoteDesglose[] {
  const mapa = new Map<number, GrupoLoteDesglose>();

  detalles.forEach((d, index) => {
    const idLote = d.id_lote_mineral;
    const existente = mapa.get(idLote);
    if (existente) {
      existente.items.push({ item: d, index });
      if (!existente.grr && d.grr) existente.grr = d.grr;
      if (!existente.grt && d.grt) existente.grt = d.grt;
      if (!existente.loteCreatedAt && d.lote_created_at) {
        existente.loteCreatedAt = d.lote_created_at;
      }
      if (!existente.loteFechaMuestreo && d.lote_fecha_muestreo) {
        existente.loteFechaMuestreo = d.lote_fecha_muestreo;
      }
    } else {
      mapa.set(idLote, {
        idLoteMineral: idLote,
        correlativo: d.lote_correlativo || `Lote #${idLote}`,
        grr: d.grr || null,
        grt: d.grt || null,
        loteCreatedAt: d.lote_created_at || null,
        loteFechaMuestreo: d.lote_fecha_muestreo || null,
        fechaIngreso: d.fecha_ingreso || null,
        conValorComercial: d.con_valor_comercial,
        tmhKg: Number(d.tmh || 0),
        leyHumedad: Number(d.ley_humedad || 0),
        tmsKg: Number(d.tms || 0),
        items: [{ item: d, index }],
      });
    }
  });

  // Ordenar Au antes que Ag dentro de cada lote
  return Array.from(mapa.values()).map((grupo) => ({
    ...grupo,
    items: [...grupo.items].sort((a, b) => {
      if (a.item.elemento_quimico === b.item.elemento_quimico) return 0;
      return a.item.elemento_quimico === ElementoQuimicoValorizacion.Oro ? -1 : 1;
    }),
  }));
}

interface Props {
  grupo: GrupoLoteDesglose;
  numeroOrden?: number;
  editable?: boolean;
  onEditItem?: (index: number) => void;
  onDeleteItem?: (index: number) => void;
  onAddElemento?: (idLoteMineral: number, elemento: ElementoQuimicoValorizacion) => void;
}

export const LoteDesgloseCard = ({
  grupo,
  numeroOrden,
  editable = false,
  onEditItem,
  onDeleteItem,
  onAddElemento,
}: Props) => {
  const tieneOro = grupo.items.some(
    (x) => x.item.elemento_quimico === ElementoQuimicoValorizacion.Oro,
  );
  const tienePlata = grupo.items.some(
    (x) => x.item.elemento_quimico === ElementoQuimicoValorizacion.Plata,
  );

  const subtotalOro = grupo.items
    .filter((x) => x.item.elemento_quimico === ElementoQuimicoValorizacion.Oro)
    .reduce((acc, x) => acc + Number(x.item.subtotal || 0), 0);

  const subtotalPlata = grupo.items
    .filter((x) => x.item.elemento_quimico === ElementoQuimicoValorizacion.Plata)
    .reduce((acc, x) => acc + Number(x.item.subtotal || 0), 0);

  const totalLote = subtotalOro + subtotalPlata;
  const tmsTon = grupo.tmsKg / 1000;
  const totalPorTms = tmsTon > 0 ? totalLote / tmsTon : 0;

  const sinValorComercial =
    grupo.conValorComercial === false ||
    (grupo.items.length > 0 &&
      grupo.items.every(
        (x) =>
          Number(x.item.subtotal || 0) === 0 &&
          Number(x.item.precio_por_tonelada || 0) === 0,
      ));

  const elementoFaltante: ElementoQuimicoValorizacion | null = !tieneOro
    ? ElementoQuimicoValorizacion.Oro
    : !tienePlata
      ? ElementoQuimicoValorizacion.Plata
      : null;

  return (
    <Paper
      p="xs"
      radius="md"
      className="bg-zinc-950/85 border border-zinc-800/90 hover:border-zinc-700/90 transition-colors space-y-2"
    >
      {/* Cabecera del lote */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-zinc-800/80">
        <Group gap={6} wrap="wrap">
          {numeroOrden !== undefined && (
            <Text fz={11} fw={700} c="zinc.4" className="font-mono">
              #{numeroOrden}
            </Text>
          )}
          <Text fz="xs" fw={800} c="white" className="font-mono">
            {grupo.correlativo}
          </Text>

          {sinValorComercial && (
            <Badge color="red" variant="light" size="xs" radius="sm">
              Sin Valor Comercial
            </Badge>
          )}

          {grupo.grr && (
            <Badge
              color="cyan"
              variant="outline"
              size="xs"
              radius="sm"
              leftSection={<IconTruckDelivery size={10} />}
            >
              GRR: {grupo.grr}
            </Badge>
          )}

          {grupo.grt && (
            <Badge color="indigo" variant="outline" size="xs" radius="sm">
              GRT: {grupo.grt}
            </Badge>
          )}

          {(grupo.loteCreatedAt || grupo.fechaIngreso) && (
            <Text fz={10} c="zinc.4" className="font-mono inline-flex items-center gap-1">
              <IconCalendar size={11} className="text-zinc-500" />
              Ing: {fmtFechaCorta(grupo.loteCreatedAt || grupo.fechaIngreso)}
            </Text>
          )}

          {grupo.loteFechaMuestreo && (
            <Text fz={10} c="zinc.4" className="font-mono">
              · Muest: {fmtFechaCorta(grupo.loteFechaMuestreo)}
            </Text>
          )}
        </Group>

        <Group gap={8} wrap="wrap">
          <Badge color="gray" variant="light" size="xs" radius="sm" className="font-mono">
            TMH: {(grupo.tmhKg / 1000).toFixed(3)} t
          </Badge>
          <Badge color="cyan" variant="light" size="xs" radius="sm" className="font-mono">
            H₂O: {grupo.leyHumedad.toFixed(2)}%
          </Badge>
          <Badge color="teal" variant="light" size="xs" radius="sm" className="font-mono">
            TMS: {tmsTon.toFixed(3)} t
          </Badge>

          {editable && elementoFaltante && onAddElemento && (
            <Button
              size="xs"
              radius="lg"
              variant="light"
              color={
                elementoFaltante === ElementoQuimicoValorizacion.Oro ? "yellow" : "cyan"
              }
              leftSection={<IconPlus size={12} />}
              onClick={() => onAddElemento(grupo.idLoteMineral, elementoFaltante)}
              className="h-6 px-2 text-[10px]"
            >
              + {elementoFaltante === ElementoQuimicoValorizacion.Oro ? "Au" : "Ag"}
            </Button>
          )}
        </Group>
      </div>

      {/* Tabla desglose estilo imprimible (Au / Ag) */}
      <Box className="overflow-x-auto">
        <table className="w-full text-[11px] border-collapse">
          <thead>
            <tr className="bg-zinc-900/90 text-zinc-400 uppercase text-[10px] tracking-wide border-b border-zinc-800">
              <th className="py-1 px-1.5 text-left font-semibold">Elem</th>
              <th className="py-1 px-1.5 text-left font-semibold">F. Doc</th>
              <th className="py-1 px-1.5 text-left font-semibold">Grupo</th>
              <th className="py-1 px-1.5 text-right font-semibold">Ley</th>
              <th className="py-1 px-1.5 text-right font-semibold">Rec%</th>
              <th className="py-1 px-1.5 text-right font-semibold">Inter</th>
              <th className="py-1 px-1.5 text-right font-semibold">Des.Int</th>
              <th className="py-1 px-1.5 text-right font-semibold">Maq</th>
              <th className="py-1 px-1.5 text-right font-semibold">RC</th>
              <th className="py-1 px-1.5 text-right font-semibold">Pen</th>
              <th className="py-1 px-1.5 text-right font-semibold">Flete</th>
              <th className="py-1 px-1.5 text-right font-semibold">Factor</th>
              <th className="py-1 px-1.5 text-right font-semibold">Prec/TMS</th>
              <th className="py-1 px-1.5 text-right font-semibold text-emerald-400">
                Subtotal US$
              </th>
              {editable && (
                <th className="py-1 px-1 text-center font-semibold w-14">Acc.</th>
              )}
            </tr>
          </thead>
          <tbody>
            {grupo.items.map(({ item: d, index }) => {
              const esOro = d.elemento_quimico === ElementoQuimicoValorizacion.Oro;
              return (
                <tr
                  key={d.id || `${d.id_lote_mineral}-${d.elemento_quimico}-${index}`}
                  className="border-b border-zinc-800/60 hover:bg-zinc-900/40 transition-colors"
                >
                  <td className="py-1.5 px-1.5 whitespace-nowrap">
                    <Badge
                      color={esOro ? "yellow" : "cyan"}
                      variant="light"
                      size="xs"
                      radius="sm"
                      fw={800}
                    >
                      {esOro ? "Au" : "Ag"}
                    </Badge>
                  </td>
                  <td className="py-1.5 px-1.5 font-mono text-zinc-300 whitespace-nowrap">
                    {fmtFechaCorta(d.fecha_documento)}
                  </td>
                  <td className="py-1.5 px-1.5 whitespace-nowrap">
                    {d.grupo_analisis_nombre ? (
                      <span className="inline-flex items-center gap-1 text-violet-300">
                        <IconFlask size={11} />
                        {d.grupo_analisis_nombre}
                      </span>
                    ) : (
                      <span className="text-zinc-500">—</span>
                    )}
                  </td>
                  <td className="py-1.5 px-1.5 text-right font-mono font-bold text-white whitespace-nowrap">
                    {Number(d.ley || 0).toFixed(3)}
                  </td>
                  <td className="py-1.5 px-1.5 text-right font-mono text-sky-300 whitespace-nowrap">
                    {Number(d.recuperacion || 0).toFixed(2)}%
                  </td>
                  <td className="py-1.5 px-1.5 text-right font-mono text-zinc-200 whitespace-nowrap">
                    ${Number(d.inter || 0).toFixed(2)}
                  </td>
                  <td className="py-1.5 px-1.5 text-right font-mono text-zinc-300 whitespace-nowrap">
                    ${Number(d.des_inter || 0).toFixed(2)}
                  </td>
                  <td className="py-1.5 px-1.5 text-right font-mono text-zinc-300 whitespace-nowrap">
                    ${Number(d.maquila || 0).toFixed(2)}
                  </td>
                  <td className="py-1.5 px-1.5 text-right font-mono text-zinc-300 whitespace-nowrap">
                    ${Number(d.consumo || 0).toFixed(2)}
                  </td>
                  <td className="py-1.5 px-1.5 text-right font-mono text-rose-300 whitespace-nowrap">
                    ${Number(d.monto_penalidad || 0).toFixed(2)}
                  </td>
                  <td className="py-1.5 px-1.5 text-right font-mono text-cyan-300 whitespace-nowrap">
                    ${Number(d.monto_flete || 0).toFixed(2)}
                  </td>
                  <td className="py-1.5 px-1.5 text-right font-mono text-zinc-400 whitespace-nowrap">
                    {Number(d.factor || 0).toFixed(5)}
                  </td>
                  <td className="py-1.5 px-1.5 text-right font-mono font-semibold text-zinc-100 whitespace-nowrap">
                    {fmtMonedaUsd(d.precio_por_tonelada)}
                  </td>
                  <td className="py-1.5 px-1.5 text-right font-mono font-bold text-emerald-300 whitespace-nowrap">
                    {fmtMonedaUsd(d.subtotal)}
                  </td>
                  {editable && (
                    <td className="py-1 px-1">
                      <Group gap={2} justify="center" wrap="nowrap">
                        <Tooltip label="Editar ítem" withArrow>
                          <ActionIcon
                            color="indigo"
                            variant="subtle"
                            size="xs"
                            radius="md"
                            onClick={() => onEditItem?.(index)}
                          >
                            <IconPencil size={13} />
                          </ActionIcon>
                        </Tooltip>
                        <Tooltip label="Quitar ítem" withArrow>
                          <ActionIcon
                            color="red"
                            variant="subtle"
                            size="xs"
                            radius="md"
                            onClick={() => onDeleteItem?.(index)}
                          >
                            <IconTrash size={13} />
                          </ActionIcon>
                        </Tooltip>
                      </Group>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </Box>

      {/* Fila resumen del lote: Au + Ag -> Total/TMS y Total Lote */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 bg-zinc-900/60 px-2.5 py-1.5 rounded-md border border-zinc-800/70">
        <Group gap="sm" wrap="wrap">
          <Text fz={10} c="zinc.4" className="font-mono">
            Au: <strong className="text-yellow-300">{fmtMonedaUsd(subtotalOro)}</strong>
          </Text>
          <Text fz={10} c="zinc.5">
            +
          </Text>
          <Text fz={10} c="zinc.4" className="font-mono">
            Ag: <strong className="text-cyan-300">{fmtMonedaUsd(subtotalPlata)}</strong>
          </Text>
        </Group>
        <Group gap="md" wrap="wrap">
          <Text fz={10} c="zinc.3" className="font-mono">
            TOTAL / TMS:{" "}
            <strong className="text-white">{fmtMonedaUsd(totalPorTms)}</strong>
          </Text>
          <Text fz={11} c="emerald.4" className="font-mono font-bold">
            TOTAL LOTE:{" "}
            <span className="text-emerald-300 font-extrabold">
              {fmtMonedaUsd(totalLote)}
            </span>
          </Text>
        </Group>
      </div>
    </Paper>
  );
};
