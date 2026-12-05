import { useEffect, useState } from "react";

type PartyLogoEditorProps = {
  acronym: string;
  initialColor: string;
  value?: string;
  onChange: (logoDataUrl: string) => void;
};

const symbols = [
  { id: "star", label: "Estrella", path: "M50 17 L58 38 L81 39 L63 53 L69 76 L50 63 L31 76 L37 53 L19 39 L42 38 Z" },
  { id: "sun", label: "Sol", path: "M50 25 A25 25 0 1 0 50 75 A25 25 0 1 0 50 25 M50 10 V18 M50 82 V90 M10 50 H18 M82 50 H90 M22 22 L28 28 M72 72 L78 78 M78 22 L72 28 M28 72 L22 78" },
  { id: "leaf", label: "Hoja", path: "M20 75 C22 28 54 12 82 18 C82 49 62 79 20 75 Z M24 74 C42 56 56 43 75 25" },
  { id: "wave", label: "Ola", path: "M12 42 C25 25 38 25 50 42 C62 59 75 59 88 42 M12 60 C25 43 38 43 50 60 C62 77 75 77 88 60" },
  { id: "columns", label: "Columnas", path: "M18 33 L50 17 L82 33 Z M23 39 H77 M28 42 V72 M43 42 V72 M57 42 V72 M72 42 V72 M20 77 H80" },
  { id: "heart", label: "Corazón", path: "M50 78 C40 68 18 51 18 35 C18 16 42 13 50 31 C58 13 82 16 82 35 C82 51 60 68 50 78 Z" },
];

function makeLogo(acronym: string, color: string, symbol: string, shape: string) {
  const selected = symbols.find((item) => item.id === symbol) ?? symbols[0];
  const background = shape === "circle"
    ? '<circle cx="50" cy="50" r="46" fill="' + color + '" />'
    : shape === "shield"
      ? '<path d="M8 8 H92 V54 Q88 78 50 94 Q12 78 8 54 Z" fill="' + color + '" />'
      : '<rect x="5" y="5" width="90" height="90" rx="18" fill="' + color + '" />';
  const safeText = acronym.replace(/[^A-Za-z0-9+.-]/g, "").slice(0, 10) || "PARTIDO";
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">' +
    background +
    '<path d="' + selected.path + '" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />' +
    '<text x="50" y="91" text-anchor="middle" font-family="Arial,sans-serif" font-size="8" font-weight="700" fill="#fff">' + safeText + '</text>' +
    '</svg>';
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

export function makeDefaultPartyLogo(acronym: string, color: string) {
  return makeLogo(acronym, color, "star", "shield");
}

const officialLogoFiles: Record<string, string> = {
  pp: "Logo del PP (2022).svg",
  psoe: "Logotipo del PSOE.svg",
  vox: "VOX logo.svg",
  sumar: "Sumar icon.svg",
  podemos: "Logo de Podemos (2022).svg",
  erc: "ERC icono 2025.svg",
  jxcat: "Junts per Catalunya (2020).svg",
  junts: "Junts per Catalunya (2020).svg",
  "eh bildu": "Icono de EH Bildu (2023).svg",
  "eaj pnv": "Icono EAJ-PNV 2025.svg",
  "eaj-pnv": "Icono EAJ-PNV 2025.svg",
  bng: "BNG logo.svg",
  cc: "Coalicion Canaria 2017.png",
  upn: "Logo vertical UPN 2017.png",
  "compromis": "Compromís (isotip).svg",
  pacma: "Logo PACMA (2013) large.svg",
  "adelante andalucia": "Adelante Andalucía Logo.svg",
  "por andalucia": "Isotipo de Por Andalucía.svg",
  upl: "Unión del Pueblo Leonés logo.svg",
  prc: "Imagotipo del PRC (2025).svg",
  mm: "Más Madrid logo.svg",
  "mes": "Més per Mallorca logo.svg",
  nc: "Nueva Canarias.svg",
  par: "Logo del PAR (2023).svg",
  "teruel existe": "Logotipo de Teruel Existe (2022).svg",
  "geroa bai": "Geroa Bai (current isotype).svg",
  gbai: "Geroa Bai (current isotype).svg",
  cup: "Logo_CUP_monocolor_2025.svg",
};

export function getPartyLogoUrl(acronym: string) {
  const key = acronym.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
  const file = officialLogoFiles[key];
  return file ? `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}` : undefined;
}

export function PartyMark({ acronym, color, imageUrl }: { acronym: string; color: string; imageUrl?: string }) {
  const resolvedImage = imageUrl ?? getPartyLogoUrl(acronym);
  return (
    <div className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-[#0a1019]" aria-label={`Identificador de ${acronym}`}>
      <div className="flex h-full w-full items-center justify-center text-[11px] font-black tracking-tight text-white" style={{ backgroundColor: color }}>
        {acronym.slice(0, 5)}
      </div>
      {resolvedImage && <img src={resolvedImage} alt={`Logotipo de ${acronym}`} loading="lazy" onError={(event) => { event.currentTarget.style.display = "none"; }} className="absolute inset-0 h-full w-full bg-white object-contain p-1" />}
    </div>
  );
}

export function PartyLogoEditor({ acronym, initialColor, value, onChange }: PartyLogoEditorProps) {
  const [color, setColor] = useState(initialColor);
  const [shape, setShape] = useState("shield");
  const [symbol, setSymbol] = useState("star");
  const [importedImage, setImportedImage] = useState(false);
  const [fit, setFit] = useState<"contain" | "cover">("contain");
  const [zoom, setZoom] = useState(100);
  const generated = makeLogo(acronym, color, symbol, shape);
  useEffect(() => {
    if (!importedImage) onChange(generated);
  }, [generated, importedImage, onChange]);
  const preview = importedImage && value ? value : generated;

  function updateDesign(nextColor = color, nextSymbol = symbol, nextShape = shape) {
    setImportedImage(false);
    onChange(makeLogo(acronym, nextColor, nextSymbol, nextShape));
  }

  function handleUpload(file?: File) {
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      window.alert("Elige una imagen PNG, JPG o WebP.");
      return;
    }
    if (file.size > 1_500_000) {
      window.alert("La imagen no puede superar 1,5 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImportedImage(true);
        onChange(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  return (
    <div className="mt-5 rounded-xl border border-white/10 bg-[#0a1019] p-4">
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex size-24 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-[#101722] p-2">
          <img src={preview} alt="Vista previa del logotipo del partido" className="h-full w-full" style={{ objectFit: importedImage ? fit : "contain", transform: importedImage ? `scale(${zoom / 100})` : undefined }} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-bold text-white">Identidad visual del partido</div>
          <p className="mt-1 text-xs leading-5 text-slate-400">Diseña un emblema sencillo o importa tu propio archivo de imagen.</p>
          <label className="mt-3 inline-flex cursor-pointer items-center rounded-lg border border-amber-300/30 bg-amber-300/10 px-3 py-2 text-xs font-semibold text-amber-100 transition hover:bg-amber-300/15">
            Importar imagen
            <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(event) => handleUpload(event.target.files?.[0])} />
          </label>
          {importedImage && <button type="button" onClick={() => updateDesign()} className="ml-2 text-xs text-slate-400 underline">Volver al creador</button>}
          {importedImage && <div className="mt-3 flex flex-wrap items-center gap-3">
            <label className="text-[11px] text-slate-400">Encuadre
              <select value={fit} onChange={(event) => setFit(event.target.value as "contain" | "cover")} className="ml-2 rounded border border-white/10 bg-[#101722] px-2 py-1 text-xs text-white"><option value="contain">Completo</option><option value="cover">Rellenar</option></select>
            </label>
            <label className="text-[11px] text-slate-400">Zoom
              <input type="range" min="80" max="140" step="5" value={zoom} onChange={(event) => setZoom(Number(event.target.value))} className="ml-2 w-24 align-middle" />
            </label>
          </div>}
        </div>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <label className="block">
          <span className="mb-1.5 block text-[11px] font-semibold text-slate-400">Color principal</span>
          <input type="color" value={color} onChange={(event) => { setColor(event.target.value); updateDesign(event.target.value); }} className="h-10 w-full cursor-pointer rounded-lg border border-white/10 bg-transparent p-1" />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[11px] font-semibold text-slate-400">Emblema</span>
          <select value={symbol} onChange={(event) => { setSymbol(event.target.value); updateDesign(color, event.target.value); }} className="w-full rounded-lg border border-white/10 bg-[#101722] px-3 py-2.5 text-xs text-white">
            {symbols.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[11px] font-semibold text-slate-400">Forma</span>
          <select value={shape} onChange={(event) => { setShape(event.target.value); updateDesign(color, symbol, event.target.value); }} className="w-full rounded-lg border border-white/10 bg-[#101722] px-3 py-2.5 text-xs text-white">
            <option value="shield">Escudo</option>
            <option value="circle">Circular</option>
            <option value="square">Cuadrada</option>
          </select>
        </label>
      </div>
      <p className="mt-3 text-[10px] leading-4 text-slate-500">Formatos admitidos: PNG, JPG y WebP · máximo 1,5 MB. El diseño se guarda en la configuración de esta partida, en este dispositivo.</p>
    </div>
  );
}
