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
    <div className="min-h-dvh w-full bg-white lg:grid lg:h-dvh lg:grid-cols-[minmax(0,50%)_minmax(0,50%)] lg:overflow-hidden px-24 py-20">
      {/* ---------------------------------------------------- Panel visual */}
      <section className="relative min-h-72 overflow-hidden lg:h-full rounded-l-2xl">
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

        <div className="relative z-10 flex flex-col gap-9 p-7 sm:p-10 lg:h-full lg:justify-between lg:gap-0 lg:px-32 lg:py-24 ">
          {/* Marca */}
          <div className="flex items-center gap-4">
            <img
              src={FaberoLogo}
              alt="Fabero"
              className="h-8 w-auto drop-shadow-md lg:h-10"
            />
            <span className="h-7 w-px bg-white/25" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/75">
              Portal de Clientes
            </span>
          </div>

          {/* Titular */}
          <div className="max-w-lg space-y-6 relative bottom-16">
            <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-amber-400 [text-shadow:0_1px_10px_rgba(0,0,0,0.85)]">
              Comercializadora · Oro y Plata
            </p>

            <h1 className=" text-[2.3rem] leading-[1.12] font-semibold tracking-[-0.01em] text-white [text-shadow:0_2px_18px_rgba(0,0,0,0.75)] sm:text-[3rem] lg:text-[3.4rem]">
              Conozca el estado de su mineral.
            </h1>

            <div className="h-px w-14 bg-amber-400" />

            <p className="max-w-md text-[15px] leading-relaxed text-white/70 [text-shadow:0_1px_12px_rgba(0,0,0,0.85)]">
              Consulte envíos, recepciones y valorizaciones de sus lotes con la
              trazabilidad completa de la planta.
            </p>
          </div>

          {/* Indicadores del carrusel */}
          <div className="flex items-center gap-2">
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
      <section className="relative flex flex-col  lg:h-full lg:overflow-y-auto bg-linear-to-r from-[#F6D365] to-[#FDA085] rounded-r-2xl">
        <div className="flex flex-1 items-center justify-center px-6 pt-20 pb-12 sm:px-10 lg:px-16">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-[440px]"
          >
            <h2 className="font-brand-serif text-[2rem] leading-tight font-semibold tracking-[-0.01em] text-zinc-900">
              Bienvenido
            </h2>
            <Text size="sm" c="gray.7" mt={6} lh={1.6}>
              Ingrese con el usuario y la contraseña de su cuenta de cliente
              para acceder a su información.
            </Text>

            {error && (
              <div
                role="alert"
                className="mt-7 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3"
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
              className="mt-9 space-y-5"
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

            <p className="mt-6 text-center text-xs leading-relaxed text-zinc-600">
              ¿Olvidó su contraseña? Solicite el reseteo al responsable de su
              cuenta en planta.
            </p>
          </motion.div>
        </div>

        {/* Pie legal */}
        <footer className="border-t border-zinc-100 px-6 py-5 sm:px-10 lg:px-16">
          <div className="flex flex-row items-center justify-center gap-2 text-[11px] text-zinc-600 sm:flex-row">
            <span>
              &copy; {new Date().getFullYear()} Fabero — Todos los derechos
              reservados
            </span>
          </div>
        </footer>
      </section>
    </div>
  );
};
