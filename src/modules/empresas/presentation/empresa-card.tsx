import { useState } from "react";
import {
  ActionIcon,
  Avatar,
  Badge,
  Box,
  Center,
  Divider,
  FileButton,
  Group,
  Loader,
  Paper,
  Stack,
  Text,
  ThemeIcon,
  Tooltip,
  UnstyledButton,
} from "@mantine/core";
import {
  BuildingLibraryIcon,
  BuildingOffice2Icon,
  BuildingOfficeIcon,
  MapPinIcon,
  PencilSquareIcon,
} from "@heroicons/react/24/outline";
import type { RES_Empresa } from "../../../service/responses/empresa";

interface EmpresaCardProps {
  empresa: RES_Empresa;
  onUpdateLogo: (id: number, file: File) => Promise<boolean>;
  onOpenCuentas: (empresa: RES_Empresa) => void;
  onEdit: (empresa: RES_Empresa) => void;
  loadingCuentas?: boolean;
}

export const EmpresaCard = ({
  empresa,
  onUpdateLogo,
  onOpenCuentas,
  onEdit,
  loadingCuentas = false,
}: EmpresaCardProps) => {
  const [isUploading, setIsUploading] = useState(false);

  const handleFileChange = async (file: File | null) => {
    if (!file) return;
    setIsUploading(true);
    try {
      await onUpdateLogo(empresa.id_empresa, file);
    } finally {
      setIsUploading(false);
    }
  };

  const cantidad = empresa.cantidad_cuentas_bancarias ?? 0;

  const ubicacion =
    [
      empresa.distrito_nombre,
      empresa.provincia_nombre,
      empresa.departamento_nombre,
    ]
      .filter(Boolean)
      .join(" · ") || null;

  const domicilio = empresa.domicilio_fiscal || null;

  return (
    <Paper
      withBorder
      radius="lg"
      p="lg"
      shadow="md"
      bg="dark.7"
      className="transition-colors duration-300 hover:border-indigo-500/50"
    >
      <Stack gap="md">
        {/* Header: RUC + Cuentas badge + Acciones */}
        <Group justify="space-between" gap="xs" wrap="nowrap">
          <Badge
            variant="filled"
            color="indigo"
            size="sm"
            radius="md"
          >
            RUC: {empresa.ruc}
          </Badge>

          <Group gap="xs" wrap="nowrap">
            <Badge
              color={cantidad > 0 ? "blue" : "cyan"}
              variant="light"
              size="sm"
              radius="xl"
            >
              {cantidad > 0
                ? `${cantidad} ${cantidad === 1 ? "cuenta" : "cuentas"}`
                : "Sin cuentas"}
            </Badge>

            <Tooltip label="Editar Empresa" withArrow>
              <ActionIcon
                variant="subtle"
                color="yellow"
                radius="xl"
                size="sm"
                onClick={() => onEdit(empresa)}
              >
                <PencilSquareIcon className="size-4" />
              </ActionIcon>
            </Tooltip>

            <Tooltip label="Gestionar Cuentas" withArrow position="left">
              <ActionIcon
                variant="subtle"
                color="blue"
                radius="xl"
                size="sm"
                onClick={() => onOpenCuentas(empresa)}
                loading={loadingCuentas}
              >
                <BuildingLibraryIcon className="size-4" />
              </ActionIcon>
            </Tooltip>
          </Group>
        </Group>

        {/* Main Info: Logo & Razón Social */}
        <Group gap="md" wrap="nowrap">
          <FileButton
            onChange={handleFileChange}
            accept="image/png,image/jpeg,image/jpg"
            disabled={isUploading}
          >
            {(props) => (
              <UnstyledButton
                {...props}
                pos="relative"
                className="group shrink-0"
              >
                <Avatar
                  src={empresa.path_logo}
                  size={48}
                  radius="md"
                  color="indigo"
                >
                  <BuildingOffice2Icon className="size-5" />
                </Avatar>

                {isUploading ? (
                  <Center
                    pos="absolute"
                    inset={0}
                    bdrs="50%"
                    bg="rgba(9, 9, 11, 0.8)"
                  >
                    <Loader size="sm" color="indigo" type="bars" />
                  </Center>
                ) : (
                  <Center
                    pos="absolute"
                    inset={0}
                    bdrs="50%"
                    bg="rgba(30, 27, 75, 0.65)"
                    className="opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Stack gap={2} align="center">
                      <PencilSquareIcon className="size-5 text-white" />
                      <Text fz={9} fw={800} c="white" tt="uppercase">
                        Cambiar
                      </Text>
                    </Stack>
                  </Center>
                )}
              </UnstyledButton>
            )}
          </FileButton>

          <Box miw={0} flex={1}>
            <Text size="md" fw={800} lh="xs" lineClamp={2}>
              {empresa.razon_social}
            </Text>
          </Box>
        </Group>

        <Divider />

        {/* Detalle: Ubicación y Domicilio Fiscal */}
        <Stack gap="sm">
          <Group align="flex-start" gap="sm" wrap="nowrap">
            <ThemeIcon variant="light" color="cyan" radius="md" size="lg">
              <MapPinIcon className="size-4" />
            </ThemeIcon>
            <Box miw={0}>
              <Text
                fz={10}
                fw={800}
                tt="uppercase"
                lts="0.12em"
                c="cyan"
                mb={2}
              >
                Ubicación
              </Text>
              {ubicacion ? (
                <Text size="sm" fw={500} lh="snug" lineClamp={2}>
                  {ubicacion}
                </Text>
              ) : (
                <Text size="sm" c="dimmed" fs="italic" lh="snug">
                  Sin ubicación registrada
                </Text>
              )}
            </Box>
          </Group>

          <Group align="flex-start" gap="sm" wrap="nowrap">
            <ThemeIcon variant="light" color="violet" radius="md" size="lg">
              <BuildingOfficeIcon className="size-4" />
            </ThemeIcon>
            <Box miw={0}>
              <Text
                fz={10}
                fw={800}
                tt="uppercase"
                lts="0.12em"
                c="grape"
                mb={2}
              >
                Domicilio Fiscal
              </Text>
              {domicilio ? (
                <Text size="sm" fw={500} lh="snug" lineClamp={2}>
                  {domicilio}
                </Text>
              ) : (
                <Text size="sm" c="dimmed" fs="italic" lh="snug">
                  Sin domicilio fiscal
                </Text>
              )}
            </Box>
          </Group>
        </Stack>
      </Stack>
    </Paper>
  );
};
