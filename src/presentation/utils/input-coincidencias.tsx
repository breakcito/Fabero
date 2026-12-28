import { useState, type ReactNode } from "react";
import { Badge, Group, Popover, Text } from "@mantine/core";
import { IconAlertTriangle } from "@tabler/icons-react";
import type { CoincidenciaItem } from "./alerta-coincidencias";

interface InputCoincidenciasProps {
  items: CoincidenciaItem[];
  entidad: string;
  children: ReactNode;
}

export const InputCoincidencias = ({
  items,
  entidad,
  children,
}: InputCoincidenciasProps) => {
  const [focused, setFocused] = useState(false);

  const ordenados = [...items].sort(
    (a, b) => Number(Boolean(b.esExacto)) - Number(Boolean(a.esExacto)),
  );
  const hayExacto = ordenados.some((i) => i.esExacto);
  const visibles = ordenados.slice(0, 8);
  const restantes = ordenados.length - visibles.length;

  return (
    <Popover
      opened={focused && items.length > 0}
      width="target"
      position="bottom-start"
      offset={4}
      zIndex={1500}
      withinPortal
      shadow="xl"
    >
      <Popover.Target>
        <div
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          className="w-full"
        >
          {children}
        </div>
      </Popover.Target>

      <Popover.Dropdown
        className="bg-zinc-950 border border-zinc-800 p-1.5 rounded-xl"
        onMouseDown={(e) => e.preventDefault()}
      >
        <Group
          gap={6}
          px={8}
          py={5}
          mb={4}
          wrap="nowrap"
          className="border-b border-zinc-800/80"
        >
          <IconAlertTriangle
            size={14}
            className={
              hayExacto
                ? "text-red-400 shrink-0"
                : "text-orange-400 shrink-0"
            }
          />
          <Text
            size="xs"
            fw={700}
            c={hayExacto ? "red.4" : "orange.4"}
            truncate
          >
            {hayExacto
              ? "Ya existe un registro igual"
              : `${entidad} similares ya registrados (${items.length})`}
          </Text>
        </Group>

        <div className="max-h-52 overflow-y-auto space-y-0.5">
          {visibles.map((item) => (
            <div
              key={item.key}
              className="px-2.5 py-1.5 rounded-lg bg-zinc-900/40 hover:bg-zinc-900 transition-colors"
            >
              <Group justify="space-between" gap={8} wrap="nowrap">
                <div style={{ minWidth: 0 }}>
                  <Text
                    size="xs"
                    fw={600}
                    c={item.esExacto ? "red.3" : "gray.2"}
                    truncate
                  >
                    {item.label}
                  </Text>
                  {item.detalle && (
                    <Text size="xs" c="dimmed" truncate>
                      {item.detalle}
                    </Text>
                  )}
                </div>
                {item.esExacto && (
                  <Badge
                    size="xs"
                    color="red"
                    variant="light"
                    className="shrink-0"
                  >
                    Ya existe
                  </Badge>
                )}
              </Group>
            </div>
          ))}
        </div>

        {restantes > 0 && (
          <Text size="xs" c="dimmed" px={8} pt={4}>
            y {restantes} más...
          </Text>
        )}
      </Popover.Dropdown>
    </Popover>
  );
};
