import {
  ActionIcon,
  Badge,
  Box,
  Divider,
  Group,
  Paper,
  Stack,
  Text,
  ThemeIcon,
  Tooltip,
} from "@mantine/core";
import {
  HomeModernIcon,
  MapPinIcon,
  PencilSquareIcon,
  PhoneIcon,
} from "@heroicons/react/24/outline";
import type { RES_Sucursal } from "../service/sucursales.responses";

interface SucursalCardProps {
  sucursal: RES_Sucursal;
  /** Abre el modal de edición de la sucursal. */
  onEdit?: (sucursal: RES_Sucursal) => void;
}

export const SucursalCard = ({ sucursal, onEdit }: SucursalCardProps) => {
  const ubicacion = [
    sucursal.departamento,
    sucursal.provincia,
    sucursal.distrito,
  ]
    .filter(Boolean)
    .join(" • ");

  const isActivo = sucursal.estado?.toLowerCase() === "activo";

  return (
    <Paper
      withBorder
      radius="xl"
      p="lg"
      shadow="md"
      bg="dark.7"
      className="transition-colors duration-300 hover:border-indigo-500/50"
    >
      <Stack gap="md">
        {/* Header: Icono, Nombre, Estado & Acción */}
        <Group justify="space-between" gap="sm" wrap="nowrap">
          <Group gap="sm" wrap="nowrap" miw={0}>
            <ThemeIcon variant="light" color="indigo" radius="md" size="md">
              <HomeModernIcon className="size-4" />
            </ThemeIcon>
            <Text size="md" fw={800} lh="xs" lineClamp={1}>
              {sucursal.nombre}
            </Text>
          </Group>

          <Group gap="xs" wrap="nowrap">
            <Badge
              variant="light"
              color={isActivo ? "green" : "red"}
              size="sm"
              radius="md"
              tt="uppercase"
            >
              {sucursal.estado}
            </Badge>

            {onEdit && (
              <Tooltip label="Editar Sucursal" withArrow>
                <ActionIcon
                  variant="subtle"
                  color="indigo"
                  radius="xl"
                  size="sm"
                  aria-label="Editar Sucursal"
                  onClick={() => onEdit(sucursal)}
                >
                  <PencilSquareIcon className="size-4" />
                </ActionIcon>
              </Tooltip>
            )}
          </Group>
        </Group>

        {/* Ubicación y Dirección */}
        <Group align="flex-start" gap="xs" wrap="nowrap">
          <Box mt={2} c={ubicacion ? "indigo.4" : "dimmed"}>
            <MapPinIcon className="size-4" />
          </Box>
          <Stack gap={4} miw={0}>
            {ubicacion ? (
              <Text size="xs" fw={600} lh="snug">
                {ubicacion}
              </Text>
            ) : (
              <Text size="xs" c="dimmed" fs="italic">
                Ubicación no especificada
              </Text>
            )}

            {sucursal.direccion ? (
              <Text size="xs" c="dimmed" lh="relaxed" lineClamp={2}>
                {sucursal.direccion}
              </Text>
            ) : (
              <Text size="xs" c="dimmed" fs="italic">
                Sin dirección registrada
              </Text>
            )}
          </Stack>
        </Group>

        {/* Teléfono */}
        {sucursal.telefono && (
          <>
            <Divider />
            <Group gap="xs" wrap="nowrap">
              <Box c="dimmed">
                <PhoneIcon className="size-3.5" />
              </Box>
              <Text size="xs" fw={700} c="dimmed" ff="monospace">
                {sucursal.telefono}
              </Text>
            </Group>
          </>
        )}
      </Stack>
    </Paper>
  );
};
