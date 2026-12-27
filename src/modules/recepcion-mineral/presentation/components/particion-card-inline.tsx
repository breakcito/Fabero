import {
  Paper,
  Text,
  Group,
  Button,
  ActionIcon,
  Tooltip,
  Badge,
  Stack,
} from "@mantine/core";
import { IconPencil, IconPrinter, IconTrash } from "@tabler/icons-react";
import type {
  RES_ParticionBalanza,
  RES_LoteMineral,
} from "../../service/recepcion-mineral.responses";

// NOTA: el campo `vehiculo_placa` se mantiene en `RES_ParticionBalanza` (lo devuelve
// el backend y se usa para el header del ticket de balanza de la partición y para el
// contexto del modal de pesaje), pero NO se renderiza como footer en este card: la
// unidad ya está implícita en la pantalla donde aparece el card.

interface ParticionCardInlineProps {
  particion: RES_ParticionBalanza;
  /**
   * Lote padre "virtual" construido en el page.tsx con los campos heredados del padre
   * (id_proveedor_minero, id_zona_origen, etc.) — necesario para abrir el modal de pesaje.
   */
  lotePadreVirtual: RES_LoteMineral;
  onEditarInfo?: (p: RES_ParticionBalanza, lotePadre: RES_LoteMineral) => void;
  onPesarInicial: (p: RES_ParticionBalanza, lotePadre: RES_LoteMineral) => void;
  onPesarFinal: (p: RES_ParticionBalanza, lotePadre: RES_LoteMineral) => void;
  onImprimirTicket: (p: RES_ParticionBalanza) => void;
  onEliminar: (p: RES_ParticionBalanza) => void;
  deletingParticionId: number | null;
}

const formatNumber = (n: number) => n.toLocaleString();

/**
 * Card visual de partición renderizado DENTRO del grid principal de "Lotes" de la
 * unidad, junto a los lotes regulares. Misma estructura visual que el card de lote
 * regular (PESO INICIAL / PESO FINAL / iconos) para no romper el flujo del operador,
 * con dos diferenciadores sutiles:
 *   - Borde izquierdo indigo (`border-l-2 border-indigo-500`) = "es partición".
 *   - Pill con la letra de la partición (A, B, C...) al costado del correlativo.
 *
 * El correlativo se muestra COMPLETO (no se trunca) para que el sufijo "-A" siempre
 * sea legible.
 */
export const ParticionCardInline = ({
  particion,
  lotePadreVirtual,
  onEditarInfo,
  onPesarInicial,
  onPesarFinal,
  onImprimirTicket,
  onEliminar,
  deletingParticionId,
}: ParticionCardInlineProps) => {
  const tieneTicket = particion.id_ticket_balanza !== null;
  const tienePesoInicial =
    particion.peso_inicial !== null && particion.peso_inicial > 0;
  const tienePesoFinal =
    particion.peso_final !== null && particion.peso_final > 0;

  return (
    <Paper
      radius="md"
      p="xs"
      withBorder
      className="border-l-2 border-l-sky-500"
    >
      <Group justify="space-between" gap={6} wrap="nowrap">
        <Group gap={4} wrap="nowrap" style={{ minWidth: 0 }}>
          <Badge
            variant="outline"
            color="cyan"
            size="md"
            radius="sm"
            title={particion.correlativo}
          >
            {particion.correlativo}
          </Badge>
          {onEditarInfo && (
            <Tooltip label="Editar información" withArrow>
              <ActionIcon
                variant="subtle"
                color="gray"
                radius="sm"
                size="sm"
                onClick={() => onEditarInfo(particion, lotePadreVirtual)}
              >
                <IconPencil size={14} />
              </ActionIcon>
            </Tooltip>
          )}
          {tieneTicket && (
            <Tooltip label="Imprimir ticket" withArrow>
              <ActionIcon
                variant="subtle"
                color="indigo"
                radius="sm"
                size="sm"
                onClick={() => onImprimirTicket(particion)}
              >
                <IconPrinter size={16} />
              </ActionIcon>
            </Tooltip>
          )}
        </Group>
        <Tooltip label="Eliminar partición" withArrow>
          <ActionIcon
            color="red"
            variant="subtle"
            radius="sm"
            size="sm"
            loading={deletingParticionId === particion.id}
            disabled={deletingParticionId === particion.id}
            onClick={() => onEliminar(particion)}
          >
            <IconTrash size={14} />
          </ActionIcon>
        </Tooltip>
      </Group>

      <Stack gap={"xs"} mt="xs">
        <Group gap={6}>
          {(particion.cliente_nombre || particion.proveedor_nombre) && (
            <Text size="11px" fw={500} tt="uppercase">
              {particion.proveedor_nombre || particion.cliente_nombre}
            </Text>
          )}
          <Text size="11px" fw={700} tt="uppercase">
            Bruto:
          </Text>
          {tienePesoInicial ? (
            <Badge
              variant="gradient"
              gradient={{ from: "teal", to: "green", deg: 45 }}
              size="md"
              radius="sm"
              style={{ cursor: "pointer" }}
              onClick={() => onPesarInicial(particion, lotePadreVirtual)}
            >
              {formatNumber(particion.peso_inicial!)} Kg
            </Badge>
          ) : (
            <Button
              size="compact-xs"
              radius="sm"
              color="yellow"
              onClick={() => onPesarInicial(particion, lotePadreVirtual)}
            >
              Pesar
            </Button>
          )}
        </Group>
        <Group gap={6}>
          <Text size="11px" fw={700} tt="uppercase">
            Tara:
          </Text>
          {tienePesoFinal ? (
            <Badge
              variant="gradient"
              gradient={{ from: "teal", to: "green", deg: 45 }}
              size="md"
              radius="sm"
              style={{ cursor: "pointer" }}
              onClick={() => onPesarFinal(particion, lotePadreVirtual)}
            >
              {formatNumber(particion.peso_final!)} Kg
            </Badge>
          ) : tienePesoInicial ? (
            <Button
              size="compact-xs"
              radius="sm"
              color="yellow"
              onClick={() => onPesarFinal(particion, lotePadreVirtual)}
            >
              Pesar
            </Button>
          ) : (
            <Text size="xs" c="dimmed">
              ---
            </Text>
          )}
        </Group>

        <Group gap={6}>
          <Text size="11px" fw={700} tt="uppercase">
            Neto:
          </Text>
          {particion.peso_neto != null && particion.peso_neto > 0 ? (
            <Badge variant="outline" color="cyan" size="md" radius="sm">
              {formatNumber(particion.peso_neto!)} Kg
            </Badge>
          ) : (
            <Text size="xs" c="dimmed">
              ---
            </Text>
          )}
        </Group>
      </Stack>
    </Paper>
  );
};
