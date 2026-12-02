import {
  Search,
  Sparkles,
  Bookmark,
  Plane,
  Info,
  UserPlus,
} from "lucide-react";

export function SidebarMenu({
  onSearch,
  onSurprise,
  onSaved,
  onCompare,
  onAbout,
  onSignUp,
}) {
  return (
    <aside className="w-72 rounded-2xl border border-white/10 bg-slate-950/60 p-4 backdrop-blur-md shadow-2xl flex flex-col gap-5 text-slate-200">
      {/* Ação Principal */}
      <div>
        <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-400 px-2">
          Explore
        </span>
        <button
          onClick={onSearch}
          className="mt-2 w-full flex items-center gap-3 rounded-xl bg-sky-500 hover:bg-sky-400 active:scale-[0.99] transition-all px-4 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-sky-500/20 cursor-pointer"
        >
          <Search className="w-4 h-4 stroke-[2.5]" />
          <span>Pesquisar país ou cidade</span>
        </button>
      </div>

      {/* Grupo Descubra */}
      <div className="border-t border-white/10 pt-4 flex flex-col gap-1">
        <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-400 px-2 mb-1">
          Descubra
        </span>
        <button
          onClick={onSurprise}
          className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-200 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-sky-400" />
          <span>Surpreenda-me</span>
        </button>
        <button
          onClick={onSaved}
          className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-200 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
        >
          <Bookmark className="w-4 h-4 text-sky-400" />
          <span>Destinos salvos</span>
        </button>
      </div>

      {/* Grupo Planeje */}
      <div className="border-t border-white/10 pt-4 flex flex-col gap-1">
        <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-400 px-2 mb-1">
          Planeje
        </span>
        <button
          onClick={onCompare}
          className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-200 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
        >
          <Plane className="w-4 h-4 text-sky-400" />
          <span>Comparador de viagem</span>
        </button>
        <button
          onClick={onAbout}
          className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-200 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
        >
          <Info className="w-4 h-4 text-slate-400" />
          <span>Sobre o Voya</span>
        </button>
      </div>

      {/* Conta no rodapé */}
      <div className="border-t border-white/10 pt-4">
        <button
          onClick={onSignUp}
          className="w-full flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-4 py-2.5 text-sm font-medium text-white transition-colors cursor-pointer"
        >
          <UserPlus className="w-4 h-4 text-sky-400" />
          <span>Criar conta</span>
        </button>
      </div>
    </aside>
  );
}