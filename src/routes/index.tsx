import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowRight,
  BarChart3,
  Building2,
  Landmark,
  Map,
  Scale,
  Vote,
} from "lucide-react";

export const Route = createFileRoute("/")({
  component: HomePage,
  head: () => ({
    meta: [
      { title: "Mandato — El simulador electoral" },
      {
        name: "description",
        content:
          "Construye un partido, compite en elecciones y gobierna. Un simulador político ambientado en España.",
      },
      { property: "og:title", content: "Mandato — El simulador electoral" },
      {
        property: "og:description",
        content: "Cada decisión tiene consecuencias. Tu mandato empieza aquí.",
      },
    ],
  }),
});

const modes = [
  {
    number: "01",
    title: "Elecciones municipales",
    description:
      "Conquista ayuntamientos, consigue concejales y negocia alcaldías municipio a municipio.",
    icon: Building2,
  },
  {
    number: "02",
    title: "Elecciones autonómicas",
    description:
      "Compite en las 17 comunidades, forma mayorías y dirige gobiernos autonómicos.",
    icon: Map,
  },
  {
    number: "03",
    title: "Elecciones generales",
    description:
      "Lucha por el Congreso y el Senado, negocia investiduras y aspira a gobernar España.",
    icon: Landmark,
  },
];

const systems = [
  {
    title: "Campañas con estrategia",
    description: "Administra recursos, comunica propuestas y responde a tus rivales.",
    icon: Vote,
  },
  {
    title: "Instituciones y pactos",
    description: "Los escaños importan: negocia apoyos, leyes y acuerdos de gobierno.",
    icon: Scale,
  },
  {
    title: "Consecuencias a largo plazo",
    description: "Tus decisiones dejan huella en la economía, la opinión pública y la siguiente elección.",
    icon: BarChart3,
  },
];

function HomePage() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#080b12] text-slate-100 selection:bg-amber-300 selection:text-slate-950">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_75%_5%,rgba(180,120,42,0.13),transparent_35%),radial-gradient(ellipse_at_0%_45%,rgba(35,67,103,0.16),transparent_38%)]" />

      <header className="relative z-10 border-b border-white/[0.08]">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
          <a href="#inicio" className="flex items-center gap-3" aria-label="Mandato, inicio">
            <div className="flex size-10 items-center justify-center rounded-xl border border-amber-300/30 bg-amber-300/10 text-amber-300">
              <Landmark size={21} strokeWidth={1.8} />
            </div>
            <div>
              <div className="text-lg font-black tracking-[0.18em]">MANDATO</div>
              <div className="text-[9px] font-semibold tracking-[0.24em] text-slate-500">
                EL SIMULADOR ELECTORAL
              </div>
            </div>
          </a>

          <div className="hidden items-center gap-8 text-sm text-slate-400 md:flex">
            <a className="transition hover:text-white" href="#modos">Elecciones</a>
            <a className="transition hover:text-white" href="#sistemas">El simulador</a>
            <a className="transition hover:text-white" href="/historial">Historial electoral</a>
            <a className="transition hover:text-white" href="/historial-senado">Historial del Senado</a>
            <a className="transition hover:text-white" href="#filosofia">La experiencia</a>
          </div>
          <a
            href="/nueva-partida"
            className="inline-flex items-center gap-2 rounded-lg border border-amber-300/40 px-4 py-2.5 text-xs font-bold tracking-wide text-amber-200 transition hover:bg-amber-300 hover:text-slate-950"
          >
            NUEVA PARTIDA <ArrowRight size={14} />
          </a>
        </nav>
      </header>

      <section id="inicio" className="relative z-[1]">
        <div className="mx-auto grid min-h-[650px] max-w-7xl items-center gap-14 px-5 py-20 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:py-28">
          <div className="max-w-2xl">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-amber-300/20 bg-amber-300/[0.07] px-3 py-1.5 text-[10px] font-bold tracking-[0.2em] text-amber-200">
              <span className="size-1.5 rounded-full bg-amber-300" />
              POLÍTICA · ESTRATEGIA · PODER
            </div>
            <h1 className="text-5xl font-black leading-[0.98] tracking-[-0.055em] sm:text-7xl">
              El poder no
              <br />
              se hereda.
              <br />
              <span className="text-amber-300">Se conquista.</span>
            </h1>
            <p className="mt-8 max-w-xl text-base leading-8 text-slate-400 sm:text-lg">
              Crea tu partido o toma las riendas de uno existente. Compite en las
              urnas, construye mayorías y gobierna. En Mandato, cada decisión
              tiene consecuencias.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <a
                href="/nueva-partida"
                className="inline-flex items-center gap-3 rounded-lg bg-amber-300 px-6 py-4 text-sm font-extrabold text-slate-950 transition hover:bg-amber-200"
              >
                Comenzar partida <ArrowRight size={17} />
              </a>
              <a
                href="#filosofia"
                className="inline-flex items-center gap-2 px-2 py-4 text-sm font-semibold text-slate-300 transition hover:text-white"
              >
                Conoce el proyecto <ArrowDown size={16} />
              </a>
            </div>
            <div className="mt-16 flex flex-wrap gap-x-8 gap-y-4 border-t border-white/10 pt-6">
              <div>
                <div className="text-2xl font-black text-white">3</div>
                <div className="mt-1 text-[10px] font-semibold tracking-[0.16em] text-slate-500">TIPOS DE ELECCIÓN</div>
              </div>
              <div>
                <div className="text-2xl font-black text-white">17</div>
                <div className="mt-1 text-[10px] font-semibold tracking-[0.16em] text-slate-500">COMUNIDADES AUTÓNOMAS</div>
              </div>
              <div>
                <div className="text-2xl font-black text-white">∞</div>
                <div className="mt-1 text-[10px] font-semibold tracking-[0.16em] text-slate-500">POSIBILIDADES POLÍTICAS</div>
              </div>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[540px]">
            <div className="absolute -inset-8 rounded-full bg-amber-300/[0.07] blur-3xl" />
            <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#101722]/90 p-5 shadow-2xl shadow-black/40 sm:p-7">
              <div className="flex items-center justify-between border-b border-white/10 pb-5">
                <div>
                  <div className="text-[10px] font-bold tracking-[0.2em] text-slate-500">CENTRO DE OPERACIONES</div>
                  <div className="mt-1 text-lg font-bold">La noche electoral</div>
                </div>
                <span className="rounded-md border border-emerald-400/20 bg-emerald-400/10 px-2.5 py-1 text-[9px] font-bold tracking-wider text-emerald-300">SIMULACIÓN</span>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-white/[0.07] bg-white/[0.035] p-4">
                  <div className="text-[10px] tracking-wider text-slate-500">ESCRUTADO</div>
                  <div className="mt-2 text-3xl font-black">68,4<span className="text-lg text-slate-500">%</span></div>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full w-[68.4%] rounded-full bg-amber-300" />
                  </div>
                </div>
                <div className="rounded-xl border border-white/[0.07] bg-white/[0.035] p-4">
                  <div className="text-[10px] tracking-wider text-slate-500">ESCAÑOS</div>
                  <div className="mt-2 text-3xl font-black">176</div>
                  <div className="mt-1 text-xs text-emerald-300">Mayoría absoluta</div>
                </div>
              </div>

              <div className="mt-6">
                <div className="mb-3 flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-300">Reparto de representación</span>
                  <span className="text-slate-500">Ejemplo visual</span>
                </div>
                <div className="flex h-3 overflow-hidden rounded-full bg-white/5">
                  <div className="w-[36%] bg-amber-300" />
                  <div className="w-[25%] bg-sky-400" />
                  <div className="w-[17%] bg-rose-400" />
                  <div className="w-[12%] bg-violet-400" />
                  <div className="w-[10%] bg-slate-500" />
                </div>
                <div className="mt-4 space-y-3">
                  {[
                    ["Partido Horizonte", "36%", "bg-amber-300", "w-[36%]"],
                    ["Alianza Popular", "25%", "bg-sky-400", "w-[25%]"],
                    ["Unión Social", "17%", "bg-rose-400", "w-[17%]"],
                  ].map(([name, value, color, width]) => (
                    <div key={name} className="flex items-center gap-3">
                      <span className={`size-2 rounded-sm ${color}`} />
                      <span className="flex-1 text-xs text-slate-400">{name}</span>
                      <span className="w-10 text-right text-xs font-bold tabular-nums text-slate-200">{value}</span>
                      <div className="h-1 w-16 overflow-hidden rounded-full bg-white/10">
                        <div className={`h-full rounded-full ${color} ${width}`} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-7 flex items-center gap-3 rounded-xl border border-amber-300/15 bg-amber-300/[0.06] p-4">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-amber-300/10 text-amber-200">
                  <Scale size={18} />
                </div>
                <div>
                  <div className="text-xs font-bold text-amber-100">La mayoría está por decidirse</div>
                  <div className="mt-1 text-[11px] text-slate-400">Los pactos pueden cambiar el resultado político.</div>
                </div>
              </div>
              <p className="mt-4 text-center text-[9px] tracking-wide text-slate-600">
                DATOS FICTICIOS · MOCKUP DE INTERFAZ, NO RESULTADOS REALES
              </p>
            </div>
            <div className="absolute -bottom-5 -left-5 hidden rounded-xl border border-white/10 bg-[#182230] px-4 py-3 shadow-xl sm:block">
              <div className="text-[9px] font-bold tracking-widest text-slate-500">TU OBJETIVO</div>
              <div className="mt-1 text-sm font-bold text-white">Formar gobierno</div>
            </div>
          </div>
        </div>
      </section>

      <section id="modos" className="relative z-[1] border-y border-white/[0.07] bg-[#0d121b]/80">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-5">
            <div>
              <div className="text-[10px] font-bold tracking-[0.22em] text-amber-300">EL TABLERO ELECTORAL</div>
              <h2 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">Tres escalas de poder.</h2>
            </div>
            <p className="max-w-md text-sm leading-6 text-slate-400">
              Desde tu primer concejal hasta la presidencia del Gobierno. Elige
              dónde empieza tu carrera política.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {modes.map((mode) => {
              const Icon = mode.icon;
              return (
                <article key={mode.number} className="group rounded-xl border border-white/10 bg-[#111925] p-6 transition duration-300 hover:-translate-y-1 hover:border-amber-300/40">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold tracking-widest text-slate-600">{mode.number}</span>
                    <Icon className="text-amber-300" size={22} strokeWidth={1.7} />
                  </div>
                  <h3 className="mt-9 text-xl font-bold">{mode.title}</h3>
                  <p className="mt-3 min-h-[72px] text-sm leading-6 text-slate-400">{mode.description}</p>
                  <div className="mt-6 flex items-center gap-2 text-xs font-bold text-amber-200">
                    Incluido en la visión del juego <ArrowRight size={14} className="transition group-hover:translate-x-1" />
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section id="sistemas" className="relative z-[1]">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
          <div className="max-w-2xl">
            <div className="text-[10px] font-bold tracking-[0.22em] text-amber-300">MÁS ALLÁ DE LAS URNAS</div>
            <h2 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">Ganar es solo el principio.</h2>
            <p className="mt-4 text-sm leading-7 text-slate-400">
              Una victoria te da poder, no garantiza que puedas conservarlo.
              Tendrás que gestionar alianzas, instituciones y las consecuencias
              de tus propias decisiones.
            </p>
          </div>
          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {systems.map((system) => {
              const Icon = system.icon;
              return (
                <div key={system.title} className="border-t border-white/10 pt-6">
                  <Icon size={22} className="text-amber-300" strokeWidth={1.7} />
                  <h3 className="mt-5 text-lg font-bold">{system.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-400">{system.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section id="filosofia" className="relative z-[1] px-5 pb-24 sm:px-8">
        <div className="mx-auto max-w-7xl overflow-hidden rounded-2xl border border-amber-300/20 bg-gradient-to-br from-[#1a2028] to-[#111722] px-7 py-12 sm:px-12 sm:py-16">
          <div className="max-w-3xl">
            <div className="text-[10px] font-bold tracking-[0.22em] text-amber-300">UNA PARTIDA. MUCHAS LEGISLATURAS.</div>
            <h2 className="mt-4 text-3xl font-black leading-tight tracking-tight sm:text-5xl">
              No juegas solo para ganar unas elecciones.
              <span className="text-amber-300"> Juegas para dejar huella.</span>
            </h2>
            <p className="mt-5 max-w-2xl text-sm leading-7 text-slate-400">
              Mandato está concebido como un simulador político de largo recorrido:
              escenarios realistas y alternativos, partidos con identidad propia y
              un país que evoluciona con cada legislatura.
            </p>
          </div>
        </div>
      </section>

      <footer className="relative z-[1] border-t border-white/[0.08]">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-7 text-[10px] tracking-wider text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <span className="font-black tracking-[0.2em] text-slate-400">MANDATO</span>
          <span>PROYECTO EN DESARROLLO · SIMULACIÓN POLÍTICA FICTICIA</span>
          <span>© {new Date().getFullYear()} MANDATO</span>
        </div>
      </footer>
    </main>
  );
}
