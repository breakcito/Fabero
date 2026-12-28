import { Alert, Badge, Group, Stack, Text } from "@mantine/core";
import { IconAlertTriangle } from "@tabler/icons-react";

export interface CoincidenciaItem {
  key: string | number;
  label: string;
  detalle?: string | null;
  esExacto?: boolean;
}

interface AlertaCoincidenciasProps {
  items: CoincidenciaItem[];
  entidad: string;
}

export const AlertaCoincidencias = ({
  items,
  entidad,
}: AlertaCoincidenciasProps) => {
  if (items.length === 0) return null;

  const ordenados = [...items].sort(
    (a, b) => Number(Boolean(b.esExacto)) - Number(Boolean(a.esExacto)),
  );
  const hayExacto = ordenados.some((i) => i.esExacto);
  const visibles = ordenados.slice(0, 5);
  const restantes = ordenados.length - visibles.length;

  return (
    <Alert
      variant="light"
      color={hayExacto ? "red" : "orange"}
      title={
        hayExacto
          ? "Ya existe un registro igual"
          : "Posibles registros similares encontrados"
      }
      icon={<IconAlertTriangle size={18} />}
      radius="lg"
      styles={{
        title: { fontSize: "13px", fontWeight: 700 },
        message: { fontSize: "12px" },
      }}
    >
      <Text size="xs">
        Verifica antes de guardar para evitar duplicar {entidad}:
      </Text>
      <Stack gap={4} mt={6}>
        {visibles.map((item) => (
          <Group key={item.key} gap={6} wrap="wrap">
            <Text
              size="xs"
              fw={700}
              c={item.esExacto ? "red.4" : "orange.4"}
            >
              • {item.label}
            </Text>
            {item.detalle && (
              <Text size="xs" c="dimmed">
                ({item.detalle})
              </Text>
            )}
            {item.esExacto && (
              <Badge size="xs" color="red" variant="light">
                Exacto
              </Badge>
            )}
          </Group>
        ))}
        {restantes > 0 && (
          <Text size="xs" c="dimmed">
            y {restantes} más...
          </Text>
        )}
      </Stack>
    </Alert>
  );
};
