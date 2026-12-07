import { useMemo } from "react";
import { Button, Group, Loader, SegmentedControl, Text } from "@mantine/core";
import { NivelAcceso } from "../../../shared/enums/_generic/nivel-acceso";
import type { RES_MenuEstructura } from "../../roles/service/roles.responses";
import type { MapaAccesos } from "../service/cuentas.responses";

interface AccesosUsuarioProps {
  /** Árbol completo de navegación. */
  estructura: RES_MenuEstructura[];
  /**
   * Vistas a las que el rol tiene acceso, como `tipo:id`
   * (`modulo:9`, `submenu:3`, `menu:7`). Solo estas se muestran: el resto
   * de vistas no le alcanzan al rol y el backend las guarda como Visor.
   */
  nodosPermitidos: string[];
  loading: boolean;
  accesos: MapaAccesos;
  onChange: (accesos: MapaAccesos) => void;
}

interface FilaProps {
  nombre: string;
  tipo: "menu" | "submenu" | "modulo";
  id: number;
  accesos: MapaAccesos;
  onChange: (accesos: MapaAccesos) => void;
}

const Fila = ({ nombre, tipo, id, accesos, onChange }: FilaProps) => {
  const clave = `${tipo}:${id}`;
  const nivel = accesos[clave] ?? NivelAcceso.Visor;

  const cambiar = (nuevo: NivelAcceso) => {
    onChange({ ...accesos, [clave]: nuevo });
  };

  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800/60 bg-zinc-950/40 px-3 py-2">
      <Text size="xs" fw={600} className="text-zinc-300 truncate">
        {nombre}
      </Text>
      <SegmentedControl
        size="xs"
        radius="xl"
        color={nivel === NivelAcceso.Editor ? "indigo" : "gray"}
        value={nivel}
        onChange={(v) => cambiar(v as NivelAcceso)}
        data={[
          { label: "Visor", value: NivelAcceso.Visor },
          { label: "Editor", value: NivelAcceso.Editor },
        ]}
        classNames={{
          root: "bg-zinc-900/70 border border-zinc-800 rounded-full p-0.5",
          label: "px-2.5 text-[11px] font-semibold",
        }}
      />
    </div>
  );
};

/**
 * Nivel de acceso del usuario en las vistas a las que su rol tiene acceso.
 *
 * Cada vista es una hoja del árbol (menu, submenu o modulo); los contenedores
 * no llevan nivel propio. Las vistas que el rol no alcanza no se muestran: el
 * backend las guarda como `Visor` (fallback).
 *
 * Sin fila en `acceso_usuario` la vista queda en `Visor`: se consulta pero no
 * se escribe. Los atajos de arriba asignan un nivel a todo el árbol de una vez.
 */
export const AccesosUsuario = ({
  estructura,
  nodosPermitidos,
  loading,
  accesos,
  onChange,
}: AccesosUsuarioProps) => {
  const permitidos = useMemo(
    () => new Set(nodosPermitidos),
    [nodosPermitidos],
  );

  /** Árbol recortado a las vistas permitidas, con las claves de sus hojas. */
  const { arbol, claves } = useMemo(() => {
    const permitidas = new Set<string>();
    const nuevasClaves: string[] = [];

    const filtrar = (menu: RES_MenuEstructura) => {
      if (!menu.es_desplegable) {
        const clave = `menu:${menu.id}`;
        if (!permitidos.has(clave)) return null;
        permitidas.add(clave);
        nuevasClaves.push(clave);
        return menu;
      }

      const submenus = menu.submenus
        .map((submenu) => {
          if (!submenu.es_desplegable) {
            const clave = `submenu:${submenu.id}`;
            if (!permitidos.has(clave)) return null;
            permitidas.add(clave);
            nuevasClaves.push(clave);
            return submenu;
          }

          const modulos = submenu.modulos.filter((modulo) => {
            const clave = `modulo:${modulo.id}`;
            if (!permitidos.has(clave)) return false;
            permitidas.add(clave);
            nuevasClaves.push(clave);
            return true;
          });

          return modulos.length > 0 ? { ...submenu, modulos } : null;
        })
        .filter((s): s is RES_MenuEstructura["submenus"][number] => s !== null);

      return submenus.length > 0 ? { ...menu, submenus } : null;
    };

    const arbolFiltrado = estructura
      .map(filtrar)
      .filter((m): m is RES_MenuEstructura => m !== null);

    return { arbol: arbolFiltrado, claves: nuevasClaves };
  }, [estructura, permitidos]);

  /** Asigna un nivel a todas las vistas permitidas de una vez. */
  const aplicarATodas = (nivel: NivelAcceso) => {
    const completo: MapaAccesos = { ...accesos };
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
        El rol seleccionado no tiene vistas asignadas.
      </Text>
    );
  }

  return (
    <div className="space-y-3">
      {/* Atajos: asignar el nivel a todo el árbol de una vez */}
      <div className="flex items-center justify-between gap-3">
        <Text
          size="10.5px"
          fw={700}
          className="uppercase tracking-widest text-zinc-500"
        >
          {claves.length} vistas
        </Text>
        <Group gap="xs">
          <Button
            size="xs"
            radius="lg"
            variant="light"
            color="gray"
            onClick={() => aplicarATodas(NivelAcceso.Visor)}
          >
            Visor
          </Button>
          <Button
            size="xs"
            radius="lg"
            variant="light"
            color="indigo"
            onClick={() => aplicarATodas(NivelAcceso.Editor)}
          >
            Editor
          </Button>
        </Group>
      </div>

      <div className="max-h-72 overflow-y-auto space-y-4 pr-1 custom-scrollbar">
        {arbol.map((menuItem) => (
          <div key={menuItem.id} className="space-y-2">
            <Text
              size="10px"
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
                        />
                      ))
                    ) : (
                      <Fila
                        nombre={submenu.nombre}
                        tipo="submenu"
                        id={submenu.id}
                        accesos={accesos}
                        onChange={onChange}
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
                />
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
