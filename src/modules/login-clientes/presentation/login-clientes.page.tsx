import { TextInput, PasswordInput, Button, Text } from "@mantine/core";
import { IconUser, IconLock, IconArrowRight } from "@tabler/icons-react";
import { motion } from "motion/react";
import {
  FaberoLogo,
  LoginClientesWallpapers,
} from "../../../presentation/assets/imports";
import { useLoginClientes } from "../hooks/useLoginClientes";

/** Estilos del formulario: panel blanco, tipografía sobria. */
const estilosInput = {
  label: {
    fontSize: 10.5,
    fontWeight: 700,
    letterSpacing: "0.12em",
    textTransform: "uppercase",
    color: "#52525B",
    marginBottom: 8,
  },
  input: {
    height: 50,
    borderRadius: 10,
    backgroundColor: "#FAFAFA",
    borderColor: "#E4E4E7",
    color: "#18181B",
    fontSize: 15,
    transition:
      "border-color .18s ease, box-shadow .18s ease, background-color .18s ease",
    "&:hover": { borderColor: "#D4D4D8" },
    "&:focus": {
      borderColor: "#4338CA",
      backgroundColor: "#FFFFFF",
      boxShadow: "0 0 0 3px rgba(67, 56, 202, 0.12)",
    },
  },
  placeholder: { color: "#A1A1AA" },
  section: { color: "#A1A1AA" },
};

/**
 * Login del portal de clientes.
 *
 * Composición minimalista en dos planos: la foto de la planta (que se
 * disuelve hacia el panel blanco) y el formulario. La disolución evita la
 * costura dura entre ambos y el formulario arranca junto al borde de la foto
 * para que la vista se lea como una sola pieza.
 */
export const LoginClientesPage = () => {
  const {
    isLoading,
    currentImageIndex,
    error,
    username,
    setUsername,
    password,
    setPassword,
    handleSubmit,
  } = useLoginClientes();

  return (
    <div className="flex min-h-dvh w-full flex-col bg-white sm:p-6 md:p-10 lg:h-dvh lg:overflow-hidden lg:p-10 xl:px-20 xl:py-14 2xl:px-24 2xl:py-20">
      <div className="flex flex-1 flex-col overflow-hidden sm:rounded-2xl sm:shadow-xl lg:grid lg:h-full lg:grid-cols-2">
        {/* ---------------------------------------------------- Panel visual */}
        <section className="relative overflow-hidden lg:h-full">
          {LoginClientesWallpapers.map((bg: string, index: number) => (
            <div
              key={index}
              className={`absolute inset-0 transition-opacity duration-[1800ms] ease-in-out ${
                index === currentImageIndex ? "opacity-100" : "opacity-0"
              }`}
            >
              <img
                src={bg}
                alt={`Planta Fabero ${index + 1}`}
                className="h-full w-full object-cover"
              />
            </div>
          ))}

          {/* Velo uniforme: oscurece la foto sin dejar manchas */}
          <div className="absolute inset-0 bg-black/55" />

          <div className="relative z-10 flex h-full flex-col justify-between gap-3 px-5 py-5 sm:gap-4 sm:px-8 sm:py-7 lg:gap-6 lg:px-12 lg:py-12 xl:px-16 xl:py-16 2xl:px-24 2xl:py-20">
            {/* Marca */}
            <div className="flex items-center gap-3 sm:gap-4">
              <img
                src={FaberoLogo}
                alt="Fabero"
                className="h-7 w-auto drop-shadow-md sm:h-8 lg:h-10"
              />
              <span className="h-5 w-px bg-white/25 sm:h-6 lg:h-7" />
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/80 sm:text-[11px] sm:tracking-[0.22em]">
                Portal de Clientes
              </span>
            </div>

            {/* Titular compacto en móvil; completo en desktop */}
            <div className="max-w-lg space-y-2 lg:my-auto lg:space-y-6 lg:py-2">
              <p className="hidden text-[11px] font-bold uppercase tracking-[0.24em] text-amber-400 [text-shadow:0_1px_10px_rgba(0,0,0,0.85)] lg:block">
                Comercializadora · Oro y Plata
              </p>

              <h1 className="text-lg leading-snug font-semibold tracking-[-0.01em] text-white [text-shadow:0_2px_18px_rgba(0,0,0,0.75)] sm:text-xl lg:text-[2.5rem] lg:leading-[1.12] xl:text-[3rem] 2xl:text-[3.4rem]">
                Conozca el estado de su mineral.
              </h1>

              <div className="hidden h-px w-14 bg-amber-400 lg:block" />

              <p className="hidden max-w-md text-[15px] leading-relaxed text-white/75 [text-shadow:0_1px_12px_rgba(0,0,0,0.85)] lg:block">
                Consulte envíos, recepciones y valorizaciones de sus lotes con
                la trazabilidad completa de la planta.
              </p>
            </div>

            {/* Indicadores del carrusel (solo desktop) */}
            <div className="hidden items-center gap-2 lg:flex">
              {LoginClientesWallpapers.map((_, index) => (
                <span
                  key={index}
                  className={`h-1 rounded-full transition-all duration-500 ${
                    index === currentImageIndex
                      ? "w-8 bg-amber-400"
                      : "w-3 bg-white/30"
                  }`}
                />
              ))}
            </div>
          </div>
        </section>

        {/* --------------------------------------------------- Panel formulario */}
        <section className="relative flex flex-1 flex-col bg-linear-to-r from-[#F6D365] to-[#FDA085] lg:h-full lg:overflow-y-auto">
          <div className="flex flex-1 items-center justify-center px-5 py-6 sm:px-10 sm:py-8 lg:px-12 xl:px-16">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="w-full max-w-[440px]"
            >
              <h2 className="text-[1.6rem] leading-tight font-semibold tracking-[-0.01em] text-zinc-900 sm:text-[2rem]">
                Bienvenido
              </h2>
              <Text size="sm" c="gray.8" mt={4} lh={1.5}>
                Ingrese con el usuario y la contraseña de su cuenta de cliente
                para acceder a su información.
              </Text>

              {error && (
                <div
                  role="alert"
                  className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 sm:mt-6"
                >
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-red-500" />
                  <p className="text-[13px] leading-snug font-medium text-red-700">
                    {error}
                  </p>
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSubmit();
                }}
                className="mt-5 space-y-3.5 sm:mt-7 sm:space-y-5"
              >
                <TextInput
                  label="Usuario / RUC"
                  placeholder="Ingresa tu usuario"
                  radius={10}
                  size="md"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  leftSection={<IconUser size={17} stroke={1.6} />}
                  styles={estilosInput}
                  autoComplete="username"
                />

                <PasswordInput
                  label="Contraseña"
                  placeholder="Ingresa tu contraseña"
                  radius={10}
                  size="md"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  leftSection={<IconLock size={17} stroke={1.6} />}
                  styles={{
                    ...estilosInput,
                    visibilityToggle: { color: "#A1A1AA" },
                  }}
                  autoComplete="current-password"
                />

                <Button
                  type="submit"
                  fullWidth
                  radius={10}
                  size="md"
                  loading={isLoading}
                  rightSection={<IconArrowRight size={17} stroke={2} />}
                  styles={{
                    root: {
                      height: 50,
                      marginTop: 10,
                      background: "#4338CA",
                      color: "#fff",
                      fontWeight: 600,
                      fontSize: 14.5,
                      letterSpacing: "0.02em",
                      boxShadow: "0 12px 26px -12px rgba(67, 56, 202, 0.6)",
                      transition:
                        "background-color .18s ease, transform .18s ease, box-shadow .18s ease",
                      "&:hover": {
                        background: "#3730A3",
                        transform: "translateY(-1px)",
                        boxShadow: "0 16px 30px -14px rgba(67, 56, 202, 0.65)",
                      },
                    },
                  }}
                >
                  Ingresar al portal
                </Button>
              </form>

              <p className="mt-6 text-center text-xs leading-relaxed text-zinc-700">
                ¿Olvidó su contraseña? Solicite el reseteo al responsable de su
                cuenta en planta.
              </p>
            </motion.div>
          </div>

          {/* Pie legal */}
          <footer className="border-t border-zinc-900/10 px-5 py-4 sm:px-10 sm:py-5 lg:px-12 xl:px-16">
            <div className="flex items-center justify-center text-center text-[11px] text-zinc-700">
              <span>
                &copy; {new Date().getFullYear()} Fabero — Todos los derechos
                reservados
              </span>
            </div>
          </footer>
        </section>
      </div>
    </div>
  );
};
