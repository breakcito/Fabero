import { useMemo } from "react";
import { Button, Group, Loader, SegmentedControl, Text } from "@mantine/core";
import { NivelAcceso } from "../../../shared/enums/_generic/nivel-acceso";
import type { RES_MenuEstructura } from "../../roles/service/roles.responses";
import type { MapaAccesos } from "../service/cuentas.responses";

const SIN_ACCESO = "";

interface AccesosUsuarioProps {
  /** Árbol completo de navegación. */
  estructura: RES_MenuEstructura[];
  loading: boolean;
  /**
   * Mapa de vistas habilitadas para la cuenta: `'modulo:9': NivelAcceso.Editor`.
   * Las claves ausentes significan `Sin acceso`.
   */
  accesos: MapaAccesos;
  onChange: (accesos: MapaAccesos) => void;
  /** Si es true (cuentas Cliente), solo permite Sin acceso o Visor. */
  soloLectura?: boolean;
}

interface FilaProps {
  nombre: string;
  tipo: "menu" | "submenu" | "modulo";
  id: number;
  accesos: MapaAccesos;
  onChange: (accesos: MapaAccesos) => void;
  soloLectura: boolean;
}

const Fila = ({
  nombre,
  tipo,
  id,
  accesos,
  onChange,
  soloLectura,
}: FilaProps) => {
  const clave = `${tipo}:${id}`;
  const nivelActual: string = (accesos[clave] as NivelAcceso | undefined) ?? SIN_ACCESO;

  const cambiar = (nuevo: string) => {
    if (nuevo === SIN_ACCESO) {
      const siguiente = { ...accesos };
      delete siguiente[clave];
      onChange(siguiente);
      return;
    }
    onChange({ ...accesos, [clave]: nuevo as NivelAcceso });
  };

  const opciones = soloLectura
    ? [
        { label: "Sin acceso", value: SIN_ACCESO },
        { label: "Visor", value: NivelAcceso.Visor },
      ]
    : [
        { label: "Sin acceso", value: SIN_ACCESO },
        { label: "Visor", value: NivelAcceso.Visor },
        { label: "Editor", value: NivelAcceso.Editor },
      ];

  const color =
    nivelActual === NivelAcceso.Editor
      ? "indigo"
      : nivelActual === NivelAcceso.Visor
        ? "teal"
        : "dark";

  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2 transition-colors ${
        nivelActual === SIN_ACCESO
          ? "border-zinc-800/40 bg-zinc-950/20"
          : "border-zinc-800/80 bg-zinc-950/60"
      }`}
    >
      <Text
        size="xs"
        fw={600}
        className={`truncate ${
          nivelActual === SIN_ACCESO ? "text-zinc-500" : "text-zinc-200"
        }`}
      >
        {nombre}
      </Text>
      <SegmentedControl
        size="xs"
        radius="xl"
        color={color}
        value={nivelActual}
        onChange={cambiar}
        data={opciones}
        classNames={{
          root: "bg-zinc-900/70 border border-zinc-800 rounded-full p-0.5 shrink-0",
          label: "px-2.5 text-[11px] font-semibold",
        }}
      />
    </div>
  );
};

/**
 * Selector de acceso por vista sobre todo el árbol de navegación.
 *
 * Cada vista hoja puede quedar en `Sin acceso` (ausente del mapa), `Visor` o
 * `Editor`. Al guardar, el backend sincroniza el rol exclusivo 1-a-1 de la
 * cuenta (`modulo_rol`) y sus niveles en `acceso_usuario`.
 */
export const AccesosUsuario = ({
  estructura,
  loading,
  accesos,
  onChange,
  soloLectura = false,
}: AccesosUsuarioProps) => {
  const { arbol, claves } = useMemo(() => {
    const todasClaves: string[] = [];

    const filtrar = (menu: RES_MenuEstructura): RES_MenuEstructura | null => {
      if (!menu.es_desplegable) {
        todasClaves.push(`menu:${menu.id}`);
        return menu;
      }

      const submenus = menu.submenus
        .map((submenu) => {
          if (!submenu.es_desplegable) {
            todasClaves.push(`submenu:${submenu.id}`);
            return submenu;
          }

          if (submenu.modulos.length === 0) return null;
          submenu.modulos.forEach((modulo) => {
            todasClaves.push(`modulo:${modulo.id}`);
          });
          return submenu;
        })
        .filter((s): s is RES_MenuEstructura["submenus"][number] => s !== null);

      return submenus.length > 0 ? { ...menu, submenus } : null;
    };

    const arbolLimpio = estructura
      .map(filtrar)
      .filter((m): m is RES_MenuEstructura => m !== null);

    return { arbol: arbolLimpio, claves: todasClaves };
  }, [estructura]);

  const totalConAcceso = useMemo(
    () => claves.filter((clave) => Boolean(accesos[clave])).length,
    [claves, accesos],
  );

  const aplicarATodas = (nivel: NivelAcceso | "") => {
    if (nivel === SIN_ACCESO) {
      onChange({});
      return;
    }
    const completo: MapaAccesos = {};
    claves.forEach((clave) => {
      completo[clave] = nivel;
    });
    onChange(completo);
  };

  if (loading) {
    return (
      <Group gap="xs" justify="center" py="md">
        <Loader size="xs" color="indigo" />
        <Text size="xs" className="text-zinc-500">
          Cargando vistas del sistema...
        </Text>
      </Group>
    );
  }

  if (arbol.length === 0) {
    return (
      <Text size="xs" className="text-zinc-500">
        No hay vistas configuradas en el sistema.
      </Text>
    );
  }

  return (
    <div className="space-y-3">
      {/* Atajos: asignar un estado a todo el árbol de una vez */}
      <div className="flex items-center justify-between gap-3">
        <Text
          size="10.5px"
          fw={700}
          className="uppercase tracking-widest text-zinc-500"
        >
          {totalConAcceso} de {claves.length} vistas con acceso
        </Text>
        <Group gap="xs">
          <Button
            size="xs"
            radius="lg"
            variant="subtle"
            color="gray"
            onClick={() => aplicarATodas(SIN_ACCESO)}
          >
            Sin acceso
          </Button>
          <Button
            size="xs"
            radius="lg"
            variant="light"
            color="teal"
            onClick={() => aplicarATodas(NivelAcceso.Visor)}
          >
            Todo Visor
          </Button>
          {!soloLectura && (
            <Button
              size="xs"
              radius="lg"
              variant="light"
              color="indigo"
              onClick={() => aplicarATodas(NivelAcceso.Editor)}
            >
              Todo Editor
            </Button>
          )}
        </Group>
      </div>

      <div className="max-h-72 overflow-y-auto space-y-4 pr-1 custom-scrollbar">
        {arbol.map((menuItem) => (
          <div key={menuItem.id} className="space-y-2">
            <Text
              size="11px"
              fw={800}
              className="uppercase tracking-widest text-zinc-400 mb-2"
            >
              {menuItem.nombre}
            </Text>

            <div className="space-y-1.5 pl-4 border-l border-zinc-800/60">
              {menuItem.es_desplegable ? (
                menuItem.submenus.map((submenu) => (
                  <div key={submenu.id} className="space-y-1.5">
                    <Text size="xs" fw={700} className="text-zinc-400 mb-1">
                      {submenu.nombre}
                    </Text>

                    {submenu.es_desplegable ? (
                      submenu.modulos.map((modulo) => (
                        <Fila
                          key={modulo.id}
                          nombre={modulo.nombre}
                          tipo="modulo"
                          id={modulo.id}
                          accesos={accesos}
                          onChange={onChange}
                          soloLectura={soloLectura}
                        />
                      ))
                    ) : (
                      <Fila
                        nombre={submenu.nombre}
                        tipo="submenu"
                        id={submenu.id}
                        accesos={accesos}
                        onChange={onChange}
                        soloLectura={soloLectura}
                      />
                    )}
                  </div>
                ))
              ) : (
                <Fila
                  nombre={menuItem.nombre}
                  tipo="menu"
                  id={menuItem.id}
                  accesos={accesos}
                  onChange={onChange}
                  soloLectura={soloLectura}
                />
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
