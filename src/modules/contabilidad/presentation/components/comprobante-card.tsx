import {
  Group,
  Text,
  Badge,
  Tooltip,
  ActionIcon,
  Progress,
  Stack,
  Paper,
  Box,
  Accordion,
  Button,
} from "@mantine/core";
import {
  IconCheck,
  IconCircleDashed,
  IconCircleCheck,
  IconBan,
  IconCash,
  IconReceipt,
  IconCalendar,
  IconPaperclip,
  IconFileDescription,
  IconShoppingCart,
  IconFileMinus,
  IconFilePlus,
  IconScale,
  IconEdit,
  IconHistory,
} from "@tabler/icons-react";
import { EstadoComprobanteCompra } from "../../../../shared/enums/contabilidad-compra/estado-comprobante-compra";
import { TipoAprobacionComprobante } from "../../../../shared/enums/contabilidad-compra/tipo-aprobacion-comprobante";
import {
  TipoNotaComprobante,
  TIPO_NOTA_COLOR,
} from "../../../../shared/enums/contabilidad-compra/tipo-nota-comprobante";
import type {
  RES_AprobacionComprobante,
  RES_ComprobanteNota,
} from "../../service/contabilidad-compra.responses";
import type { RES_ComprobanteCompra } from "../../service/contabilidad-compra.responses";
import type { RES_ComprobanteVenta } from "../../service/contabilidad-venta.responses";
import type { IArchivo } from "../../../../shared/interfaces/archivo";
import { useDocumentosCompraPdf } from "../../hooks/useDocumentosCompraPdf";

interface ComprobanteCardProps {
  comprobante: RES_ComprobanteCompra | RES_ComprobanteVenta;
  anulando: boolean;
  aprobandoTipo?: TipoAprobacionComprobante | null;
  onAprobar?: (tipo: TipoAprobacionComprobante) => void;
  onAnular: () => void;
  onEditar?: () => void;
  onVerHistorialCambios?: () => void;
  onVerPagos: () => void;
  onVerEvidencias: () => void;
  onEmitirNota?: (tipo: TipoNotaComprobante) => void;
  onAnularNota?: (idNota: number) => void;
  onVerDocumentosNota?: (documentos: IArchivo[]) => void;
  anulandoNotaId?: number | null;
  onMarcarPagado?: () => void;
  marcandoPagado?: boolean;
}

const COLOR_BY_TIPO: Record<TipoAprobacionComprobante, string> = {
  [TipoAprobacionComprobante.Comercial]: "blue",
  [TipoAprobacionComprobante.Contabilidad]: "indigo",
  [TipoAprobacionComprobante.Gerencia]: "violet",
  [TipoAprobacionComprobante.Documentaria]: "yellow",
};

const badgeEstado = (estado: string) => {
  switch (estado) {
    case "En Espera":
      return (
        <Badge color="gray" variant="light" size="sm">
          {estado}
        </Badge>
      );
    case "En Proceso":
      return (
        <Badge color="indigo" variant="filled" size="sm">
          {estado}
        </Badge>
      );
    case "Pagado":
      return (
        <Badge color="teal" variant="filled" size="sm">
          {estado}
        </Badge>
      );
    case "Anulado":
      return (
        <Badge color="red" variant="light" size="sm">
          {estado}
        </Badge>
      );
    default:
      return (
        <Badge color="gray" variant="light" size="sm">
          {estado}
        </Badge>
      );
  }
};

const badgeTipoPago = (tipoPago?: string | null) => {
  if (!tipoPago) return null;
  switch (tipoPago) {
    case "Anticipo":
      return (
        <Badge color="violet" variant="light" size="sm">
          Anticipo
        </Badge>
      );
    case "Mixto":
      return (
        <Badge color="orange" variant="light" size="sm">
          Mixto
        </Badge>
      );
    case "Transferencia":
      return (
        <Badge color="cyan" variant="light" size="sm">
          Transferencia
        </Badge>
      );
    default:
      return (
        <Badge color="gray" variant="light" size="sm">
          {tipoPago}
        </Badge>
      );
  }
};

const formatFecha = (iso: string): string => {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("es-PE", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  } catch {
    return iso;
  }
};

const findAprob = (
  aprobaciones: RES_AprobacionComprobante[],
  tipo: TipoAprobacionComprobante,
) =>
  aprobaciones.find((a) => {
    if (a.tipo === tipo) return true;
    if (
      tipo === TipoAprobacionComprobante.Gerencia &&
      (a.tipo as unknown as string) === "Documentaria"
    )
      return true;
    return false;
  }) ?? null;

const MiniAprobacionChip = ({
  tipo,
  aprobaciones,
  aprobandoTipo,
  onAprobar,
}: {
  tipo: TipoAprobacionComprobante;
  aprobaciones: RES_AprobacionComprobante[];
  aprobandoTipo?: TipoAprobacionComprobante | null;
  onAprobar: (tipo: TipoAprobacionComprobante) => void;
}) => {
  const ap = findAprob(aprobaciones, tipo);
  const aprobado = ap?.esta_aprobado ?? false;
  const color = COLOR_BY_TIPO[tipo];
  const isThisLoading = aprobandoTipo === tipo;

  const tooltipLabel = aprobado
    ? `${tipo}: Aprobado por ${ap?.empleado_registro_nombre ?? "Usuario"}${ap?.created_at ? ` (${formatFecha(ap.created_at)})` : ""}`
    : `${tipo}: Pendiente — Clic para aprobar`;

  return (
    <Tooltip label={tooltipLabel} withArrow position="top">
      <ActionIcon
        variant={aprobado ? "filled" : "light"}
        color={aprobado ? color : "gray"}
        size="lg"
        radius="md"
        loading={isThisLoading}
        style={{ cursor: aprobado ? "default" : "pointer" }}
        onClick={() => !aprobado && !aprobandoTipo && onAprobar(tipo)}
      >
        {aprobado ? (
          <IconCircleCheck size={18} />
        ) : (
          <IconCircleDashed size={18} />
        )}
      </ActionIcon>
    </Tooltip>
  );
};

const MOTIVOS_NC_NO_MONETARIOS = new Set([
  "Modificación de datos",
  "Anulación de la operación",
  "01",
  "02",
  "03",
]);

const esNotaMonetaria = (n: RES_ComprobanteNota): boolean => {
  if (typeof n.afecta_monto === "boolean") {
    return n.afecta_monto;
  }
  if (n.tipo === TipoNotaComprobante.Credito) {
    return !MOTIVOS_NC_NO_MONETARIOS.has(n.motivo ?? "");
  }
  return true;
};

const resolverSignoNota = (n: RES_ComprobanteNota): -1 | 0 | 1 => {
  if (typeof n.signo === "number") {
    return n.signo;
  }
  if (n.tipo === TipoNotaComprobante.Credito) {
    return esNotaMonetaria(n) ? -1 : 0;
  }
  return n.motivo === "Descuento en el valor" ? -1 : 1;
};

export const ComprobanteCard = ({
  comprobante,
  anulando,
  aprobandoTipo,
  onAprobar,
  onAnular,
  onEditar,
  onVerHistorialCambios,
  onVerPagos,
  onVerEvidencias,
  onEmitirNota,
  onAnularNota,
  onVerDocumentosNota,
  anulandoNotaId = null,
  onMarcarPagado,
  marcandoPagado = false,
}: ComprobanteCardProps) => {
  const { imprimirDocumento, loadingDoc } = useDocumentosCompraPdf();
  const isCompra = "aprobaciones" in comprobante;
  const isAnulado =
    comprobante.estado === EstadoComprobanteCompra.Anulado ||
    comprobante.estado === "Anulado";
  const numEvidencias = Array.isArray(comprobante.evidencias)
    ? comprobante.evidencias.length
    : 0;
  const numCambiosLog =
    isCompra &&
    Array.isArray((comprobante as RES_ComprobanteCompra).cambios_log)
      ? ((comprobante as RES_ComprobanteCompra).cambios_log?.length ?? 0)
      : 0;

  // Notas de crédito / débito (solo comprobantes de compra)
  const notas = isCompra
    ? ((comprobante as RES_ComprobanteCompra).notas ?? [])
    : [];
  const notasVigentes = notas.filter((n) => !n.es_anulado);
  const notasDirimencia = notasVigentes.filter(esNotaMonetaria);
  const tieneNotas = notasDirimencia.length > 0;
  const deltaNeto = isCompra
    ? ((comprobante as RES_ComprobanteCompra).delta_neto ?? 0)
    : 0;

  // Un comprobante no puede tener notas monetarias (dirimencia) de crédito y de débito vigentes a la vez.
  const tieneNotaCredito = notasDirimencia.some(
    (n) => n.tipo === TipoNotaComprobante.Credito,
  );
  const tieneNotaDebito = notasDirimencia.some(
    (n) => n.tipo === TipoNotaComprobante.Debito,
  );

  // Monto real del comprobante vs. monto pagable (con notas rige el ajustado)
  const montoNetoReal = comprobante.monto_neto;
  const montoNetoPagar = isCompra
    ? ((comprobante as RES_ComprobanteCompra).monto_neto_efectivo ??
      montoNetoReal)
    : montoNetoReal;
  const detraccionSolesReal = comprobante.monto_detraccion_soles;
  const detraccionSolesPagar = isCompra
    ? ((comprobante as RES_ComprobanteCompra).monto_detraccion_soles_efectivo ??
      detraccionSolesReal)
    : detraccionSolesReal;

  // Saldo a favor: lo ya pagado que supera el neto ajustado (tras notas de crédito)
  const saldoAFavor = isCompra
    ? ((comprobante as RES_ComprobanteCompra).saldo_a_favor_neto ?? 0)
    : 0;
  const saldoAFavorDetraccion = isCompra
    ? ((comprobante as RES_ComprobanteCompra).saldo_a_favor_detraccion ?? 0)
    : 0;

  const saldoPendienteNeto = Math.max(
    montoNetoPagar - comprobante.avance_pago_neto,
    0,
  );
  const saldoPendienteDetraccion = Math.max(
    detraccionSolesPagar - comprobante.avance_pago_detraccion,
    0,
  );

  const pctPagadoNeto = !isAnulado
    ? montoNetoPagar > 0
      ? Math.min(100, (comprobante.avance_pago_neto / montoNetoPagar) * 100)
      : 100
    : 0;

  const pctPagadoDetraccion = !isAnulado
    ? detraccionSolesPagar > 0
      ? Math.min(
          100,
          (comprobante.avance_pago_detraccion / detraccionSolesPagar) * 100,
        )
      : 100
    : 0;

  // El anticipo NO se suma al pagado de los comprobantes de COMPRA: el backend ya lo
  // resta del valor de venta al calcular el total
  // (ContabilidadCompraData::calcular_importes -> valor_venta = subtotal - descuento -
  // monto_pagado_anticipos, y total = valor_venta + IGV). Sumarlo aqui lo contaria dos
  // veces y la barra de avance se descuadraria (llegaria a 100% con el anticipo solo y
  // el texto "Pagado: $X / $Y" mostraria X > Y). El anticipo ya se muestra en el
  // desplegable de Lotes Valorizados.
  // En los comprobantes de VENTA el total es bruto (aun no descuenta el anticipo), asi
  // que ahi si debe sumar.
  const totalPagadoUsd = isAnulado
    ? 0
    : (isCompra ? 0 : comprobante.monto_pagado_anticipos) +
      comprobante.avance_pago_neto +
      (comprobante.tipo_cambio_venta > 0
        ? comprobante.avance_pago_detraccion / comprobante.tipo_cambio_venta
        : 0);

  const totalDolares = isCompra
    ? ((comprobante as RES_ComprobanteCompra).total ?? 0)
    : ((comprobante as RES_ComprobanteVenta).total_dolares ?? 0);

  // Comprobantes de valorizaciones sin valor comercial: no admiten notas
  // (no hay monto que ajustar). Se ocultan los botones y el desplegable.
  const esSinValorComercial = isCompra && totalDolares <= 0;

  const pctPagadoTotal =
    !isAnulado && totalDolares > 0
      ? Math.min(100, (totalPagadoUsd / totalDolares) * 100)
      : 0;

  const isDetraccionSaldado =
    !isAnulado &&
    (detraccionSolesPagar <= 0.001 || saldoPendienteDetraccion <= 0.01);

  const isNetoSaldado =
    !isAnulado && (montoNetoPagar <= 0.001 || saldoPendienteNeto <= 0.01);

  const isTotalSaldado =
    !isAnulado &&
    (pctPagadoTotal >= 99.99 || totalDolares - totalPagadoUsd <= 0.01);

  const todasAprobadas = isCompra
    ? (comprobante as RES_ComprobanteCompra).aprobaciones.every(
        (a) => a.esta_aprobado,
      )
    : true;

  const renderBadgeEstadoPago = (isSaldado: boolean) => {
    if (isAnulado) {
      return (
        <Badge variant="light" color="red" size="sm">
          Anulado
        </Badge>
      );
    }
    return (
      <Badge variant="light" color={isSaldado ? "teal" : "gray"} size="sm">
        {isSaldado ? "Saldado" : "Pendiente"}
      </Badge>
    );
  };

  return (
    <Paper
      p="md"
      radius="lg"
      bg="#0f0f12"
      className={`border ${isAnulado ? "border-red-900/40" : "border-zinc-800"} hover:border-indigo-500/60 transition-all`}
    >
      <Group justify="space-between" align="flex-start" mb="sm">
        <Stack gap={2}>
          <Group gap={6} wrap="wrap" align="center">
            <Text fw={800} c="cyan.4" fz="sm" className="font-mono">
              {comprobante.codigo_completo}
            </Text>
            {badgeEstado(comprobante.estado)}
            {isCompra && totalDolares <= 0 && (
              <Badge variant="light" color="red" size="sm" radius="md" fw={700}>
                Sin Valor Comercial
              </Badge>
            )}
            {tieneNotas && (
              <Tooltip
                label={`Dirimencia: ${notasDirimencia.length} nota(s) de ajuste. El saldo pagable está ajustado.`}
                withArrow
                multiline
                w={260}
              >
                <Badge
                  variant="light"
                  color="cyan"
                  size="sm"
                  radius="md"
                  fw={700}
                  leftSection={<IconScale size={11} />}
                >
                  Dirimencia ({notasDirimencia.length})
                </Badge>
              </Tooltip>
            )}
            {!isCompra &&
              "tipo_pago" in comprobante &&
              badgeTipoPago((comprobante as RES_ComprobanteVenta).tipo_pago)}
            {isCompra && !isAnulado && (
              <Group gap={4} ml={4} wrap="nowrap">
                <Tooltip
                  label="Nota de Ingreso al Almacén"
                  withArrow
                  position="top"
                >
                  <Button
                    size="compact-xs"
                    variant="light"
                    color="yellow"
                    radius="md"
                    leftSection={<IconFileDescription size={12} />}
                    loading={loadingDoc[`${comprobante.id}-nia`]}
                    disabled={loadingDoc[`${comprobante.id}-nia`]}
                    onClick={() =>
                      imprimirDocumento(
                        comprobante as RES_ComprobanteCompra,
                        "nia",
                      )
                    }
                  >
                    NIA
                  </Button>
                </Tooltip>

                <Tooltip label="Orden de Compra" withArrow position="top">
                  <Button
                    size="compact-xs"
                    variant="light"
                    color="indigo"
                    radius="md"
                    leftSection={<IconShoppingCart size={12} />}
                    loading={loadingDoc[`${comprobante.id}-oc`]}
                    disabled={loadingDoc[`${comprobante.id}-oc`]}
                    onClick={() =>
                      imprimirDocumento(
                        comprobante as RES_ComprobanteCompra,
                        "oc",
                      )
                    }
                  >
                    OC
                  </Button>
                </Tooltip>

                {onEmitirNota && (
                  <>
                    <Tooltip
                      label={
                        tieneNotaDebito
                          ? "Emitir Nota de Crédito (Modificación de datos o Anulación de la operación)"
                          : "Emitir Nota de Crédito (monto, datos o anulación)"
                      }
                      withArrow
                      multiline
                      w={260}
                    >
                      <span className="inline-flex">
                        <Button
                          size="compact-xs"
                          variant="light"
                          color={TIPO_NOTA_COLOR[TipoNotaComprobante.Credito]}
                          radius="md"
                          leftSection={<IconFileMinus size={12} />}
                          onClick={() =>
                            onEmitirNota(TipoNotaComprobante.Credito)
                          }
                        >
                          NC
                        </Button>
                      </span>
                    </Tooltip>

                    {!esSinValorComercial && (
                      <Tooltip
                        label={
                          tieneNotaCredito
                            ? "El comprobante ya tiene una Nota de Crédito de dirimencia vigente."
                            : "Emitir Nota de Débito (dirimencia: aumento o descuento)"
                        }
                        withArrow
                        multiline
                        w={260}
                      >
                        <span className="inline-flex">
                          <Button
                            size="compact-xs"
                            variant="light"
                            color={TIPO_NOTA_COLOR[TipoNotaComprobante.Debito]}
                            radius="md"
                            leftSection={<IconFilePlus size={12} />}
                            disabled={tieneNotaCredito}
                            onClick={() =>
                              onEmitirNota(TipoNotaComprobante.Debito)
                            }
                          >
                            ND
                          </Button>
                        </span>
                      </Tooltip>
                    )}
                  </>
                )}
              </Group>
            )}
          </Group>
          <Group gap={4}>
            <IconCalendar size={13} className="text-zinc-300" />
            <Text size="xs" c="white">
              {formatFecha(comprobante.fecha_emision)}
            </Text>
            {isCompra ? (
              <>
                <Text size="xs" c="white">
                  ·
                </Text>
                <Text size="xs" fw={700} c="white">
                  {(comprobante as RES_ComprobanteCompra).proveedor_nombre}
                </Text>
                <Text size="xs" c="white">
                  (
                  {(comprobante as RES_ComprobanteCompra).concesion_nombre ??
                    "—"}
                  )
                </Text>
              </>
            ) : (
              <>
                <Text size="xs" c="white">
                  ·
                </Text>
                <Badge color="indigo" variant="light" size="xs">
                  Planta
                </Badge>
                <Text size="xs" fw={700} c="white">
                  {(comprobante as RES_ComprobanteVenta).planta_nombre}
                </Text>
                <Text size="xs" c="white">
                  (
                  {(comprobante as RES_ComprobanteVenta).empresa_nombre ??
                    "Fabero"}
                  )
                </Text>
              </>
            )}
          </Group>
        </Stack>
        <Group gap={6}>
          {isCompra && onVerHistorialCambios && (
            <Tooltip
              label={
                numCambiosLog > 0
                  ? `Historial de cambios (${numCambiosLog})`
                  : "Historial de cambios"
              }
            >
              <ActionIcon
                size="lg"
                variant="light"
                color={numCambiosLog > 0 ? "amber" : "gray"}
                radius="md"
                onClick={onVerHistorialCambios}
              >
                <IconHistory size={18} />
              </ActionIcon>
            </Tooltip>
          )}
          {isCompra && !isAnulado && onEditar && (
            <Tooltip label="Editar comprobante">
              <ActionIcon
                size="lg"
                variant="light"
                color="blue"
                radius="md"
                onClick={onEditar}
              >
                <IconEdit size={18} />
              </ActionIcon>
            </Tooltip>
          )}
          <Tooltip
            label={
              numEvidencias > 0
                ? `Ver Evidencias (${numEvidencias})`
                : "Ver Evidencias (0)"
            }
          >
            <ActionIcon
              size="lg"
              variant="light"
              color={numEvidencias > 0 ? "indigo" : "gray"}
              radius="md"
              onClick={onVerEvidencias}
            >
              <IconPaperclip size={18} />
            </ActionIcon>
          </Tooltip>
          <Tooltip
            label={
              isAnulado
                ? "Ver Historial de Pagos (Anulado)"
                : "Ver / Registrar Pagos"
            }
          >
            <ActionIcon
              size="lg"
              variant={isAnulado ? "light" : "filled"}
              color={isAnulado ? "red" : "teal"}
              radius="md"
              onClick={onVerPagos}
            >
              <IconCash size={18} />
            </ActionIcon>
          </Tooltip>
          {!isAnulado && (
            <Tooltip label="Anular comprobante">
              <ActionIcon
                size="lg"
                variant="light"
                color="red"
                radius="md"
                loading={anulando}
                disabled={anulando}
                onClick={onAnular}
              >
                <IconBan size={18} />
              </ActionIcon>
            </Tooltip>
          )}
        </Group>
      </Group>

      <Group grow align="stretch" mb="sm">
        <div
          className={`bg-zinc-900/50 border ${isAnulado ? "border-red-900/30" : "border-indigo-500/30"} rounded-lg p-3`}
        >
          <Group justify="space-between">
            <Text
              size="xs"
              tt="uppercase"
              c={isAnulado ? "red.4" : "indigo.4"}
              fw={700}
            >
              Total
            </Text>
            {renderBadgeEstadoPago(isTotalSaldado)}
          </Group>
          <Text fz="lg" fw={800} c="white" className="font-mono">
            $ {totalDolares.toFixed(2)}
          </Text>
          {isCompra ? (
            <Text size="xs" c="white">
              V. Venta: ${" "}
              {(comprobante as RES_ComprobanteCompra).valor_venta.toFixed(2)} ·
              IGV: ${" "}
              {(comprobante as RES_ComprobanteCompra).monto_igv.toFixed(2)}
            </Text>
          ) : (
            <Text size="xs" c="white">
              Equiv: S/{" "}
              {(comprobante as RES_ComprobanteVenta).total_soles.toFixed(2)} ·
              IGV: S/{" "}
              {(comprobante as RES_ComprobanteVenta).monto_igv_soles.toFixed(2)}
            </Text>
          )}

          <Progress
            value={pctPagadoTotal}
            color={isAnulado ? "red" : "indigo"}
            size="xs"
            mt={6}
          />
          <Text size="xs" c="white" mt={4} fw={500}>
            Pagado: $ {totalPagadoUsd.toFixed(2)} / $ {totalDolares.toFixed(2)}
          </Text>
        </div>
        <div
          className={`bg-zinc-900/50 border ${isAnulado ? "border-red-900/30" : "border-yellow-500/30"} rounded-lg p-3`}
        >
          <Group justify="space-between">
            <Text
              size="xs"
              tt="uppercase"
              c={isAnulado ? "red.4" : "yellow.4"}
              fw={700}
            >
              Detracción
            </Text>
            {renderBadgeEstadoPago(isDetraccionSaldado)}
          </Group>
          <Text fz="lg" fw={800} c="white" className="font-mono">
            S/ {detraccionSolesPagar.toFixed(2)}
          </Text>
          <Text size="xs" c="white">
            Equiv: $ {comprobante.monto_detraccion.toFixed(2)}
          </Text>
          <Text size="xs" c="white">
            TC: {comprobante.tipo_cambio_venta.toFixed(3)} ·{" "}
            {(comprobante.porcentaje_detraccion * 100).toFixed(0)}%
          </Text>
          {saldoAFavorDetraccion > 0 && (
            <Text size="xs" c="yellow.4" fw={700} mt={2}>
              Saldo a favor: S/ {saldoAFavorDetraccion.toFixed(2)}
            </Text>
          )}
          <Progress
            value={pctPagadoDetraccion}
            color={isAnulado ? "red" : "yellow"}
            size="xs"
            mt={6}
          />
          <Text size="xs" c="white" mt={4} fw={500}>
            Pagado: S/{" "}
            {(isAnulado ? 0 : comprobante.avance_pago_detraccion).toFixed(2)} /
            S/ {detraccionSolesPagar.toFixed(2)}
          </Text>
        </div>
        <div
          className={`bg-zinc-900/50 border ${isAnulado ? "border-red-900/30" : "border-teal-500/30"} rounded-lg p-3`}
        >
          <Group justify="space-between">
            <Text
              size="xs"
              tt="uppercase"
              c={isAnulado ? "red.4" : "teal.4"}
              fw={700}
            >
              Saldo Neto
            </Text>
            {renderBadgeEstadoPago(isNetoSaldado)}
          </Group>
          <Text fz="lg" fw={800} c="white" className="font-mono">
            $ {montoNetoPagar.toFixed(2)}
          </Text>
          {tieneNotas && (
            <Text size="xs" c="zinc.4" fw={600}>
              Comprobante: $ {montoNetoReal.toFixed(2)}
            </Text>
          )}

          <Text size="xs" c="white">
            TC: {comprobante.tipo_cambio_venta.toFixed(3)}
          </Text>
          {saldoAFavor > 0 && (
            <Text size="xs" c="yellow.4" fw={700} mt={2}>
              Saldo a favor: $ {saldoAFavor.toFixed(2)}
            </Text>
          )}
          <Progress
            value={pctPagadoNeto}
            color={isAnulado ? "red" : "teal"}
            size="xs"
            mt={6}
          />
          <Text size="xs" c="white" mt={4} fw={500}>
            Pagado: ${" "}
            {(isAnulado ? 0 : comprobante.avance_pago_neto).toFixed(2)} / ${" "}
            {montoNetoPagar.toFixed(2)}
          </Text>
        </div>
      </Group>

      <Accordion
        variant="separated"
        mt="sm"
        transitionDuration={200}
        radius="md"
      >
        <Accordion.Item value="lotes">
          <Accordion.Control className="bg-zinc-900/40! border! border-zinc-800! hover:bg-zinc-900/60!">
            <Group justify="space-between" w="100%">
              <Group gap={6}>
                <IconReceipt size={14} className="text-amber-400" />
                <Text fz="xs" fw={700} c="amber.4">
                  Lotes Valorizados (
                  {comprobante.lotes_valorizados?.length ?? 0})
                </Text>
              </Group>
            </Group>
          </Accordion.Control>
          <Accordion.Panel className="bg-zinc-900/40! border-zinc-800!">
            {comprobante.lotes_valorizados &&
            comprobante.lotes_valorizados.length > 0 ? (
              <Stack gap={6}>
                {comprobante.lotes_valorizados.map((l) => (
                  <Group
                    key={l.id}
                    justify="space-between"
                    p="xs"
                    className={`rounded-md bg-zinc-950/50 border border-zinc-800 border-l-4 ${
                      l.elemento_quimico === "Oro"
                        ? "border-l-yellow-500"
                        : "border-l-zinc-500"
                    }`}
                  >
                    <Group gap={6}>
                      <Badge
                        color={l.elemento_quimico === "Oro" ? "yellow" : "gray"}
                        variant="filled"
                        size="xs"
                      >
                        {l.elemento_quimico}
                      </Badge>
                      <Text fz="xs" fw={700} className="font-mono">
                        {l.lote_correlativo ?? "—"}
                      </Text>
                      {Number(l.subtotal || 0) === 0 && (
                        <Badge variant="light" color="red" size="xs" fw={700}>
                          Sin Valor Comercial
                        </Badge>
                      )}
                    </Group>
                    <Group gap={4}>
                      <Text fz={9} c="dimmed" tt="uppercase" fw={700}>
                        Subtotal
                      </Text>
                      <Text
                        fz="xs"
                        fw={800}
                        c={
                          Number(l.subtotal || 0) === 0 ? "dimmed" : "emerald.4"
                        }
                        className="font-mono"
                      >
                        $ {l.subtotal.toFixed(2)}
                      </Text>
                    </Group>
                  </Group>
                ))}
                {!isAnulado &&
                  (isCompra ? (
                    <Box className="border-t border-zinc-800 pt-2 mt-1">
                      <Stack gap={4}>
                        <Group justify="space-between">
                          <Text size="xs" c="zinc.5" tt="uppercase" fw={600}>
                            Subtotal Lotes
                          </Text>
                          <Text
                            size="xs"
                            fw={600}
                            c="zinc.3"
                            className="font-mono"
                          >
                            ${" "}
                            {(
                              comprobante as RES_ComprobanteCompra
                            ).subtotal_sin_descuento.toFixed(2)}
                          </Text>
                        </Group>
                        {((comprobante as RES_ComprobanteCompra).descuento ??
                          0) > 0 && (
                          <Group justify="space-between">
                            <Text size="xs" c="amber.4">
                              (–) Descuento
                            </Text>
                            <Text
                              size="xs"
                              fw={600}
                              c="amber.4"
                              className="font-mono"
                            >
                              –${" "}
                              {(
                                comprobante as RES_ComprobanteCompra
                              ).descuento.toFixed(2)}
                            </Text>
                          </Group>
                        )}
                        {((comprobante as RES_ComprobanteCompra)
                          .monto_pagado_anticipos ?? 0) > 0 && (
                          <Group justify="space-between">
                            <Text size="xs" c="indigo.4">
                              Anticipos
                            </Text>
                            <Text
                              size="xs"
                              fw={600}
                              c="indigo.4"
                              className="font-mono"
                            >
                              –${" "}
                              {(
                                comprobante as RES_ComprobanteCompra
                              ).monto_pagado_anticipos.toFixed(2)}
                            </Text>
                          </Group>
                        )}
                        <Group justify="space-between">
                          <Text c="cyan.4" tt="uppercase" size="xs">
                            Valor Venta
                          </Text>
                          <Text
                            size="xs"
                            fw={600}
                            c="cyan.4"
                            className="font-mono"
                          >
                            ${" "}
                            {(
                              comprobante as RES_ComprobanteCompra
                            ).valor_venta.toFixed(2)}
                          </Text>
                        </Group>
                        <Group justify="space-between">
                          <Text size="xs" c="zinc.4">
                            IGV (
                            {(Number(
                              (comprobante as RES_ComprobanteCompra)
                                .porcentaje_igv || 0.18,
                            ) <= 1
                              ? Number(
                                  (comprobante as RES_ComprobanteCompra)
                                    .porcentaje_igv || 0.18,
                                ) * 100
                              : Number(
                                  (comprobante as RES_ComprobanteCompra)
                                    .porcentaje_igv || 18,
                                )
                            ).toFixed(0)}
                            %)
                          </Text>
                          <Text
                            size="xs"
                            fw={600}
                            c="zinc.3"
                            className="font-mono"
                          >
                            +${" "}
                            {(
                              comprobante as RES_ComprobanteCompra
                            ).monto_igv.toFixed(2)}
                          </Text>
                        </Group>
                        <Box className="border-t border-zinc-800 pt-2 mt-1">
                          <Group justify="space-between">
                            <Text size="xs" c="emerald.4" fw={700} tt="uppercase">
                              Total
                            </Text>
                            <Text
                              size="xs"
                              fw={800}
                              c="emerald.4"
                              className="font-mono"
                            >
                              $ {totalDolares.toFixed(2)}
                            </Text>
                          </Group>
                        </Box>
                      </Stack>
                    </Box>
                  ) : (
                    ((comprobante as RES_ComprobanteVenta).descuento ?? 0) >
                      0 && (
                      <Box className="border-t border-zinc-800 pt-2 mt-1">
                        <Stack gap={4}>
                          <Group justify="space-between">
                            <Text size="xs" c="zinc.5" tt="uppercase" fw={600}>
                              Subtotal Lotes
                            </Text>
                            <Text
                              size="xs"
                              fw={600}
                              c="zinc.3"
                              className="font-mono"
                            >
                              ${" "}
                              {comprobante.total_dolares_antes_descuento.toFixed(
                                2,
                              )}
                            </Text>
                          </Group>
                          <Group justify="space-between">
                            <Text size="xs" c="amber.4">
                              (–) Descuento
                            </Text>
                            <Text
                              size="xs"
                              fw={600}
                              c="amber.4"
                              className="font-mono"
                            >
                              –${" "}
                              {(
                                comprobante as RES_ComprobanteVenta
                              ).descuento.toFixed(2)}
                            </Text>
                          </Group>
                          <Box className="border-t border-zinc-800 pt-2 mt-1">
                            <Group justify="space-between">
                              <Text
                                size="xs"
                                c="emerald.4"
                                fw={700}
                                tt="uppercase"
                              >
                                Total
                              </Text>
                              <Text
                                size="xs"
                                fw={800}
                                c="emerald.4"
                                className="font-mono"
                              >
                                $ {comprobante.total_dolares.toFixed(2)}
                              </Text>
                            </Group>
                          </Box>
                        </Stack>
                      </Box>
                    )
                  ))}
              </Stack>
            ) : (
              <Text fz="xs" c="dimmed" fs="italic" ta="center" py="sm">
                No hay lotes valorizados registrados.
              </Text>
            )}
          </Accordion.Panel>
        </Accordion.Item>

        {isCompra && (!esSinValorComercial || notas.length > 0) && (
          <Accordion.Item value="notas">
            <Accordion.Control className="bg-zinc-900/40! border! border-zinc-800! hover:bg-zinc-900/60!">
              <Group justify="space-between" w="100%">
                <Group gap={6}>
                  <IconScale size={14} className="text-cyan-400" />
                  <Text fz="xs" fw={700} c="cyan.4">
                    Notas de Crédito / Débito ({notas.length})
                  </Text>
                </Group>
                {tieneNotas && (
                  <Badge variant="light" color="cyan" size="xs" fw={700}>
                    Saldo ajustado
                  </Badge>
                )}
              </Group>
            </Accordion.Control>
            <Accordion.Panel className="bg-zinc-900/40! border-zinc-800!">
              {notas.length === 0 ? (
                <Text fz="xs" c="dimmed" fs="italic" ta="center" py="sm">
                  No se han emitido notas sobre este comprobante.
                </Text>
              ) : (
                <Stack gap={6}>
                  {notas.map((n) => (
                    <Group
                      key={n.id}
                      justify="space-between"
                      p="xs"
                      className={`rounded-md bg-zinc-950/50 border border-zinc-800 border-l-4 ${
                        n.es_anulado
                          ? "border-l-zinc-700 opacity-60"
                          : n.tipo === TipoNotaComprobante.Credito
                            ? "border-l-teal-500"
                            : "border-l-orange-500"
                      }`}
                    >
                      <Group gap={6} wrap="nowrap">
                        <Badge
                          color={TIPO_NOTA_COLOR[n.tipo]}
                          variant="filled"
                          size="xs"
                          className="shrink-0"
                        >
                          {n.tipo === TipoNotaComprobante.Credito ? "NC" : "ND"}
                        </Badge>
                        <Stack gap={0}>
                          <Group gap={6}>
                            <Text size="xs" fw={700} className="font-mono">
                              {n.codigo_nota ?? "—"}
                            </Text>
                            {n.es_anulado && (
                              <Badge
                                variant="light"
                                color="red"
                                size="xs"
                                fw={700}
                              >
                                Anulada
                              </Badge>
                            )}
                          </Group>
                          <Text size="xs" c="zinc.4">
                            {n.motivo_descripcion ?? n.motivo ?? "—"} ·{" "}
                            {formatFecha(n.fecha_emision)}
                          </Text>
                          {n.documentos && n.documentos.length > 0 && (
                            <Tooltip
                              label={n.documentos
                                .map((d) => d.nombre_original)
                                .join(", ")}
                              withArrow
                              multiline
                              w={260}
                            >
                              <Group gap={4} wrap="nowrap" className="min-w-0">
                                <IconPaperclip
                                  size={11}
                                  className="text-indigo-400 shrink-0"
                                />
                                <Text
                                  size="xs"
                                  c="indigo.3"
                                  className="truncate"
                                  maw={150}
                                >
                                  {n.documentos.length === 1
                                    ? n.documentos[0].nombre_original
                                    : `${n.documentos.length} documentos`}
                                </Text>
                              </Group>
                            </Tooltip>
                          )}
                        </Stack>
                      </Group>
                      <Group gap={8} wrap="nowrap">
                        {(() => {
                          const signoNota = resolverSignoNota(n);
                          if (signoNota === 0) {
                            return (
                              <Badge variant="light" color="gray" size="xs">
                                Sin efecto
                              </Badge>
                            );
                          }
                          return (
                            <Text
                              fz="xs"
                              fw={800}
                              c={signoNota < 0 ? "teal.4" : "orange.4"}
                              className="font-mono"
                            >
                              {signoNota < 0 ? "−" : "+"}${n.monto.toFixed(2)}
                            </Text>
                          );
                        })()}
                        {n.documentos &&
                          n.documentos.length > 0 &&
                          onVerDocumentosNota && (
                            <Tooltip
                              label={`${n.documentos.length} documento(s) adjunto(s)`}
                              withArrow
                            >
                              <ActionIcon
                                size="md"
                                variant="light"
                                color="indigo"
                                radius="md"
                                onClick={() =>
                                  onVerDocumentosNota(n.documentos ?? [])
                                }
                              >
                                <IconPaperclip size={16} />
                              </ActionIcon>
                            </Tooltip>
                          )}
                        {onAnularNota && !n.es_anulado && !isAnulado && (
                          <Tooltip label="Anular esta nota">
                            <ActionIcon
                              size="md"
                              variant="light"
                              color="red"
                              radius="md"
                              loading={anulandoNotaId === n.id}
                              disabled={anulandoNotaId === n.id}
                              onClick={() => onAnularNota(n.id)}
                            >
                              <IconBan size={16} />
                            </ActionIcon>
                          </Tooltip>
                        )}
                      </Group>
                    </Group>
                  ))}
                  <Box className="border-t border-zinc-800 pt-2 mt-1">
                    <Group justify="space-between">
                      <Text size="xs" c="zinc.5" tt="uppercase" fw={600}>
                        Efecto total en el neto
                      </Text>
                      <Text
                        size="xs"
                        fw={700}
                        c={
                          deltaNeto < 0
                            ? "teal.4"
                            : deltaNeto > 0
                              ? "orange.4"
                              : "zinc.3"
                        }
                        className="font-mono"
                      >
                        {deltaNeto < 0 ? "−" : deltaNeto > 0 ? "+" : ""}$
                        {Math.abs(deltaNeto).toFixed(2)}
                      </Text>
                    </Group>
                    <Group justify="space-between">
                      <Text size="xs" c="zinc.5" tt="uppercase" fw={600}>
                        Neto a pagar (ajustado)
                      </Text>
                      <Text size="xs" fw={700} c="white" className="font-mono">
                        $ {montoNetoPagar.toFixed(2)}
                      </Text>
                    </Group>
                  </Box>
                </Stack>
              )}
            </Accordion.Panel>
          </Accordion.Item>
        )}
      </Accordion>

      {isCompra && onAprobar && (
        <Group justify="space-between" align="center" mt="md">
          <Group gap="xs">
            <Text size="xs" tt="uppercase" fw={700} c="dimmed">
              Aprobaciones:
            </Text>
            <MiniAprobacionChip
              tipo={TipoAprobacionComprobante.Comercial}
              aprobaciones={(comprobante as RES_ComprobanteCompra).aprobaciones}
              aprobandoTipo={aprobandoTipo}
              onAprobar={onAprobar}
            />
            <MiniAprobacionChip
              tipo={TipoAprobacionComprobante.Contabilidad}
              aprobaciones={(comprobante as RES_ComprobanteCompra).aprobaciones}
              aprobandoTipo={aprobandoTipo}
              onAprobar={onAprobar}
            />
            <MiniAprobacionChip
              tipo={TipoAprobacionComprobante.Gerencia}
              aprobaciones={(comprobante as RES_ComprobanteCompra).aprobaciones}
              aprobandoTipo={aprobandoTipo}
              onAprobar={onAprobar}
            />
          </Group>
          <Text size="xs" c="dimmed">
            Reg: {comprobante.empleado_registro_nombre ?? "—"}
          </Text>
        </Group>
      )}

      {!isCompra && (
        <Group justify="space-between" align="center" mt="md">
          <Group gap="xs">
            <Badge variant="outline" color="cyan" size="xs">
              Contabilidad Venta
            </Badge>
            {onMarcarPagado &&
              !isAnulado &&
              comprobante.estado !== "Pagado" && (
                <Button
                  size="compact-xs"
                  variant="light"
                  color="teal"
                  radius="lg"
                  leftSection={<IconCheck size={12} />}
                  loading={marcandoPagado}
                  disabled={marcandoPagado}
                  onClick={onMarcarPagado}
                >
                  Marcar Pagado
                </Button>
              )}
          </Group>
          <Text size="xs" c="dimmed">
            Reg: {comprobante.empleado_registro_nombre ?? "—"}
          </Text>
        </Group>
      )}

      {isCompra && todasAprobadas && !isAnulado && (
        <Group justify="flex-end" mt="sm">
          <Group gap={6} className="text-teal-400">
            <IconCheck size={14} />
            <Text size="xs" fw={700}>
              Aprobado — pagos habilitados
            </Text>
          </Group>
        </Group>
      )}
    </Paper>
  );
};
