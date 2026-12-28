import {
  ActionIcon,
  Badge,
  Box,
  CopyButton,
  Divider,
  Flex,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  ThemeIcon,
  Tooltip,
} from "@mantine/core";
import {
  IconBuildingBank,
  IconCash,
  IconCheck,
  IconCopy,
  IconCreditCard,
  IconPencil,
  IconPower,
} from "@tabler/icons-react";
import { Moneda } from "../../../../shared/enums/_generic/moneda";
import { EstadoBase } from "../../../../shared/enums/_generic/estado-base";
import type { CuentaBancariaItem } from "../../../../shared/interfaces/cuenta-bancaria";

interface Props<T extends CuentaBancariaItem> {
  cuenta: T;
  onEdit?: () => void;
  onToggleStatus?: () => void;
  loadingStatus?: boolean;
}

export function CuentaBancaria<T extends CuentaBancariaItem>({
  cuenta,
  onEdit,
  onToggleStatus,
  loadingStatus,
}: Props<T>) {
  const isSoles = cuenta.moneda === Moneda.Soles;
  const isActivo = cuenta.estado === EstadoBase.Activo;
  const monedaColor = isSoles ? "indigo" : "teal";

  return (
    <Paper
      withBorder
      radius="lg"
      p="md"
      bg="dark.7"
      opacity={isActivo ? 1 : 0.6}
    >
      <Stack gap="sm">
        {/* Header */}
        <Flex
          direction={{ base: "column", sm: "row" }}
          align={{ base: "stretch", sm: "center" }}
          justify="space-between"
          gap="sm"
        >
          <Group gap="sm" wrap="nowrap" miw={0} flex={1}>
            <ThemeIcon
              variant="light"
              color={monedaColor}
              size="lg"
              radius="xl"
            >
              <IconBuildingBank size={18} stroke={1.5} />
            </ThemeIcon>

            <Stack gap={0} miw={0}>
              <Text size="sm" fw={600} truncate="end" title={cuenta.banco}>
                {cuenta.banco}
              </Text>
              {cuenta.banco_abv && (
                <Text fz={11} fw={500} c="dimmed" tt="uppercase" lts="0.06em">
                  {cuenta.banco_abv}
                </Text>
              )}
            </Stack>
          </Group>

          {/* Badges y acciones */}
          <Group gap="xs" wrap="nowrap" justify="flex-end">
            <Badge
              color={monedaColor}
              variant="light"
              size="sm"
              radius="xl"
              leftSection={<IconCash size={10} />}
            >
              {cuenta.moneda}
            </Badge>

            {cuenta.es_para_detraccion && (
              <Badge color="yellow.9" variant="dot" size="sm" radius="xl">
                Detracción
              </Badge>
            )}

            <Badge
              color={isActivo ? "green" : "red"}
              variant="light"
              size="sm"
              radius="xl"
            >
              {cuenta.estado}
            </Badge>

            {(onEdit || onToggleStatus) && (
              <Divider orientation="vertical" my={4} />
            )}

            {onEdit && (
              <Tooltip label="Editar Cuenta" withArrow>
                <ActionIcon
                  variant="subtle"
                  color="blue"
                  radius="xl"
                  size="md"
                  onClick={onEdit}
                >
                  <IconPencil size={16} stroke={1.5} />
                </ActionIcon>
              </Tooltip>
            )}

            {onToggleStatus && (
              <Tooltip
                label={isActivo ? "Inactivar Cuenta" : "Activar Cuenta"}
                withArrow
              >
                <ActionIcon
                  variant="subtle"
                  color={isActivo ? "orange" : "green"}
                  radius="xl"
                  size="md"
                  loading={loadingStatus}
                  onClick={onToggleStatus}
                >
                  <IconPower size={16} stroke={1.5} />
                </ActionIcon>
              </Tooltip>
            )}
          </Group>
        </Flex>

        <Divider />

        {/* Body: Nro de Cuenta y CCI */}
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
          <Paper withBorder radius="md" p="xs" bg="dark.8">
            <Group justify="space-between" gap="xs" wrap="nowrap">
              <Box miw={0} flex={1}>
                <Text
                  fz={9}
                  fw={700}
                  c="dimmed"
                  tt="uppercase"
                  lts="0.1em"
                  mb={2}
                >
                  Número de Cuenta
                </Text>
                <Group gap={6} wrap="nowrap">
                  <Box c="dimmed" lh={0}>
                    <IconCreditCard size={14} />
                  </Box>
                  <Text
                    size="xs"
                    fw={500}
                    ff="monospace"
                    truncate="end"
                    title={cuenta.numero_cuenta}
                  >
                    {cuenta.numero_cuenta}
                  </Text>
                </Group>
              </Box>

              <CopyButton value={cuenta.numero_cuenta} timeout={2000}>
                {({ copied, copy }) => (
                  <Tooltip
                    label={copied ? "Copiado!" : "Copiar Número"}
                    withArrow
                  >
                    <ActionIcon
                      variant="subtle"
                      color={copied ? "green" : "gray"}
                      size="sm"
                      onClick={copy}
                    >
                      {copied ? (
                        <IconCheck size={14} />
                      ) : (
                        <IconCopy size={14} />
                      )}
                    </ActionIcon>
                  </Tooltip>
                )}
              </CopyButton>
            </Group>
          </Paper>

          <Paper withBorder radius="md" p="xs" bg="dark.8">
            <Group justify="space-between" gap="xs" wrap="nowrap">
              <Box miw={0} flex={1}>
                <Text
                  fz={9}
                  fw={700}
                  c="dimmed"
                  tt="uppercase"
                  lts="0.1em"
                  mb={2}
                >
                  Código Interbancario (CCI)
                </Text>
                {cuenta.cci ? (
                  <Text
                    size="xs"
                    fw={500}
                    ff="monospace"
                    truncate="end"
                    title={cuenta.cci}
                  >
                    {cuenta.cci}
                  </Text>
                ) : (
                  <Text size="xs" c="dimmed" fs="italic">
                    No registrado
                  </Text>
                )}
              </Box>

              {cuenta.cci && (
                <CopyButton value={cuenta.cci} timeout={2000}>
                  {({ copied, copy }) => (
                    <Tooltip
                      label={copied ? "Copiado!" : "Copiar CCI"}
                      withArrow
                    >
                      <ActionIcon
                        variant="subtle"
                        color={copied ? "green" : "gray"}
                        size="sm"
                        onClick={copy}
                      >
                        {copied ? (
                          <IconCheck size={14} />
                        ) : (
                          <IconCopy size={14} />
                        )}
                      </ActionIcon>
                    </Tooltip>
                  )}
                </CopyButton>
              )}
            </Group>
          </Paper>
        </SimpleGrid>
      </Stack>
    </Paper>
  );
}
