"use client";
import { useEffect, useState } from "react";
import {
  Search, Sparkles, Bookmark, BookmarkCheck, Plane, Info, ArrowLeft, LogOut,
  Images, Utensils, Lightbulb, Landmark, CloudSun, MapPin, Trash2, Home,
  ExternalLink, LocateFixed,
} from "lucide-react";

const ROTULO = {
  pais: "País",
  estado: "Estado / região",
  cidade: "Cidade",
  continente: "Continente",
};

const SECOES = [
  { id: "geral", nome: "Visão geral", icone: Images },
  { id: "comida", nome: "Ver comida típica", icone: Utensils },
  { id: "curiosidades", nome: "Ver mais curiosidades", icone: Lightbulb },
  { id: "pontos", nome: "Ver pontos turísticos", icone: Landmark },
  { id: "clima", nome: "Clima na data da viagem", icone: CloudSun },
];

function Item({ icone: Icone, onClick, ativo, children }) {
  return (
    <button
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition ${
        ativo ? "bg-cyan-500/20 text-cyan-200" : "text-slate-200 hover:bg-white/10"
      }`}
    >
      <Icone size={18} className="shrink-0 text-cyan-400" />
      {children}
    </button>
  );
}

function Titulo({ children }) {
  return (
    <p className="px-3 pb-1 pt-3 text-[11px] font-semibold tracking-widest text-slate-400">
      {children}
    </p>
  );
}

export default function Painel({
  local,
  secao,
  onSecao,
  onEscolher,
  salvos,
  erroSalvos,
  destinoSalvo,
  onAlternarSalvo,
  onRemoverSalvo,
  usuario,
  onSair,
}) {
  const [tela, setTela] = useState("menu"); // menu | busca | embreve
  const [tituloEmBreve, setTituloEmBreve] = useState("");
  const [consulta, setConsulta] = useState("");
  const [resultados, setResultados] = useState([]);
  const [buscando, setBuscando] = useState(false);
  const [erroBusca, setErroBusca] = useState("");
  const [localizacao, setLocalizacao] = useState(null);
  const [buscandoLocalizacao, setBuscandoLocalizacao] = useState(false);
  const [erroLocalizacao, setErroLocalizacao] = useState("");
  const [consultaOrigem, setConsultaOrigem] = useState("");
  const [resultadosOrigem, setResultadosOrigem] = useState([]);
  const [buscandoOrigem, setBuscandoOrigem] = useState(false);

  // busca enquanto a pessoa digita (com um pequeno atraso)
  useEffect(() => {
    const termo = consulta.trim();
    if (termo.length < 2) return;

    let cancelado = false;
    const timer = setTimeout(async () => {
      setResultados([]);
      setErroBusca("");
      try {
        const r = await fetch(`/api/busca?q=${encodeURIComponent(termo)}`);
        const dados = await r.json();
        if (!r.ok) {
          throw new Error(dados.erro || "Não foi possível concluir a busca.");
        }
        if (!cancelado) setResultados(dados);
      } catch (erro) {
        if (!cancelado) {
          setResultados([]);
          setErroBusca(erro.message || "Não foi possível concluir a busca.");
        }
      } finally {
        if (!cancelado) setBuscando(false);
      }
    }, 350);
    return () => {
      cancelado = true;
      clearTimeout(timer);
    };
  }, [consulta]);

  const lista = consulta.trim().length < 2 ? [] : resultados;

  function abrirEmBreve(titulo) {
    setTituloEmBreve(titulo);
    setTela("embreve");
  }

  function encontrarVoos() {
    setTela("voos");
    setErroLocalizacao("");
    setLocalizacao(null);

    if (!navigator.geolocation) {
      setErroLocalizacao("Este navegador não disponibiliza acesso à localização.");
      return;
    }

    setBuscandoLocalizacao(true);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const ponto = { lat: coords.latitude, lng: coords.longitude };
        try {
          const url = new URL("https://nominatim.openstreetmap.org/reverse");
          url.search = new URLSearchParams({
            format: "jsonv2",
            zoom: "10",
            lat: String(ponto.lat),
            lon: String(ponto.lng),
          }).toString();
          const resposta = await fetch(url);
          if (!resposta.ok) {
            throw new Error(`OpenStreetMap respondeu com HTTP ${resposta.status}`);
          }
          const dados = await resposta.json();
          const endereco = dados.address || {};
          const cidade =
            endereco.city ||
            endereco.town ||
            endereco.village ||
            endereco.municipality ||
            endereco.county;
          setLocalizacao({
            ...ponto,
            nome: [cidade, endereco.state, endereco.country].filter(Boolean).join(", "),
          });
          setErroLocalizacao("");
        } catch (erro) {
          console.error("Não foi possível identificar a cidade da localização:", erro);
          setLocalizacao({ ...ponto, nome: "sua localização atual" });
          setErroLocalizacao(
            "Não consegui identificar sua cidade, mas ainda é possível ver aeroportos próximos no mapa."
          );
        } finally {
          setBuscandoLocalizacao(false);
        }
      },
      (erro) => {
        const mensagens = {
          1: "A permissão de localização foi negada. Você pode permitir o acesso nas configurações do navegador.",
          2: "O navegador recebeu a permissão, mas o dispositivo não conseguiu fornecer a posição. Confira se os serviços de localização do aparelho estão ativados ou pesquise sua cidade abaixo.",
          3: "A localização demorou demais para responder. Tente novamente.",
        };
        setErroLocalizacao(
          mensagens[erro.code] || "Não foi possível acessar sua localização."
        );
        setBuscandoLocalizacao(false);
      },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 }
    );
  }

  async function buscarOrigem(event) {
    event.preventDefault();
    const termo = consultaOrigem.trim();
    if (termo.length < 2) return;

    setBuscandoOrigem(true);
    setErroLocalizacao("");
    setResultadosOrigem([]);
    try {
      const resposta = await fetch(`/api/busca?q=${encodeURIComponent(termo)}`);
      const dados = await resposta.json();
      if (!resposta.ok) {
        throw new Error(dados.erro || "Não foi possível pesquisar esse local.");
      }
      const locais = dados.filter(
        (item) => Number.isFinite(item.lat) && Number.isFinite(item.lng)
      );
      setResultadosOrigem(locais);
      if (locais.length === 0) {
        setErroLocalizacao("Não encontrei esse local. Tente informar uma cidade ou país.");
      }
    } catch (erro) {
      console.error("Erro ao pesquisar cidade de origem para voos:", erro);
      setErroLocalizacao(erro.message || "Não foi possível pesquisar esse local.");
    } finally {
      setBuscandoOrigem(false);
    }
  }

  const linkAeroportos = localizacao
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `aeroportos perto de ${localizacao.lat},${localizacao.lng}`
      )}`
    : "";
  const buscaVoos = localizacao
    ? `https://www.google.com/travel/flights?q=${encodeURIComponent(
        `voos saindo de ${localizacao.nome}`
      )}`
    : "";
  const buscaCompanhias = localizacao
    ? `https://www.google.com/search?q=${encodeURIComponent(
        `companhias aéreas saindo de ${localizacao.nome}`
      )}`
    : "";
  const destinoAluguel = local
    ? [local.nome, local.estado, local.pais].filter(Boolean).join(", ")
    : "";
  const destinoCodificado = encodeURIComponent(destinoAluguel);

  const caixa =
    "fixed left-4 top-4 bottom-4 z-30 flex w-72 flex-col rounded-2xl border border-white/10 bg-slate-950/70 p-4 text-white backdrop-blur";

  if (tela === "voos") {
    return (
      <aside className={caixa}>
        <button
          onClick={() => setTela("menu")}
          className="mb-3 flex items-center gap-2 text-sm text-slate-300 hover:text-white"
        >
          <ArrowLeft size={16} /> Voltar
        </button>
        <h2 className="text-lg font-bold">Encontrar voos</h2>
        <p className="mt-2 text-xs leading-relaxed text-slate-400">
          Ao continuar, o navegador pedirá sua permissão. As coordenadas serão consultadas
          no OpenStreetMap para identificar a cidade e não serão salvas pelo Voya.
        </p>
        {!localizacao && (
          <button
            onClick={encontrarVoos}
            disabled={buscandoLocalizacao}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-sky-500 px-3 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-400 disabled:cursor-wait disabled:opacity-60"
          >
            <LocateFixed size={17} />
            {buscandoLocalizacao ? "Localizando..." : "Usar minha localização"}
          </button>
        )}
        {erroLocalizacao && (
          <p className="mt-3 text-sm text-amber-200">{erroLocalizacao}</p>
        )}
        {!localizacao && (
          <form onSubmit={buscarOrigem} className="mt-4 border-t border-white/10 pt-4">
            <label htmlFor="origem-voo" className="mb-2 block text-xs text-slate-400">
              Ou pesquise sua cidade ou país
            </label>
            <div className="flex gap-2">
              <input
                id="origem-voo"
                value={consultaOrigem}
                onChange={(event) => setConsultaOrigem(event.target.value)}
                placeholder="Ex.: São Paulo"
                className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-400"
              />
              <button
                type="submit"
                disabled={buscandoOrigem || consultaOrigem.trim().length < 2}
                className="rounded-xl border border-white/10 px-3 py-2 text-sm text-slate-200 hover:bg-white/10 disabled:opacity-50"
              >
                {buscandoOrigem ? "..." : "Buscar"}
              </button>
            </div>
            {resultadosOrigem.length > 0 && (
              <div className="mt-2 max-h-40 space-y-1 overflow-y-auto">
                {resultadosOrigem.map((item, index) => (
                  <button
                    key={`${item.tipo}-${item.nome}-${index}`}
                    type="button"
                    onClick={() => {
                      setLocalizacao({
                        lat: item.lat,
                        lng: item.lng,
                        nome: [item.nome, item.estado, item.pais].filter(Boolean).join(", "),
                      });
                      setResultadosOrigem([]);
                      setErroLocalizacao("");
                    }}
                    className="w-full rounded-lg px-3 py-2 text-left text-sm text-slate-200 hover:bg-white/10"
                  >
                    <span className="block truncate">{item.nome}</span>
                    <span className="block truncate text-xs text-slate-400">
                      {[item.estado, item.pais].filter(Boolean).join(", ") || "País"}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </form>
        )}
        {localizacao && (
          <div className="mt-4 space-y-3">
            <p className="text-sm text-slate-300">
              Origem aproximada:{" "}
              <span className="text-cyan-200">{localizacao.nome}</span>
            </p>
            {[
              { nome: "Aeroportos próximos · Google Maps", href: linkAeroportos },
              { nome: "Pesquisar voos · Google Flights", href: buscaVoos },
              { nome: "Pesquisar companhias aéreas", href: buscaCompanhias },
            ].map((link) => (
              <a
                key={link.nome}
                href={link.href}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-3 text-sm text-slate-200 hover:border-cyan-400/40 hover:bg-white/10"
              >
                {link.nome}
                <ExternalLink size={15} className="shrink-0 text-cyan-300" />
              </a>
            ))}
            <button
              onClick={encontrarVoos}
              disabled={buscandoLocalizacao}
              className="w-full py-2 text-xs text-slate-400 hover:text-white"
            >
              Atualizar localização
            </button>
          </div>
        )}
      </aside>
    );
  }

  if (tela === "alugueis") {
    return (
      <aside className={caixa}>
        <button
          onClick={() => setTela("menu")}
          className="mb-3 flex items-center gap-2 text-sm text-slate-300 hover:text-white"
        >
          <ArrowLeft size={16} /> Voltar
        </button>
        <h2 className="text-lg font-bold">Aluguéis</h2>
        {local ? (
          <>
            <p className="mt-1 text-sm text-cyan-200">{destinoAluguel}</p>
            <p className="mt-2 text-xs text-slate-400">
              Busque casas e apartamentos para este destino em sites de hospedagem.
            </p>
            <div className="mt-4 space-y-3">
              {[
                {
                  nome: "Airbnb",
                  href: `https://www.airbnb.com/s/${destinoCodificado}/homes`,
                },
                {
                  nome: "Booking.com",
                  href: `https://www.booking.com/searchresults.html?ss=${destinoCodificado}&nflt=ht_id%3D201`,
                },
                {
                  nome: "Vrbo",
                  href: `https://www.vrbo.com/search?destination=${destinoCodificado}`,
                },
              ].map((link) => (
                <a
                  key={link.nome}
                  href={link.href}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-3 text-sm text-slate-200 hover:border-cyan-400/40 hover:bg-white/10"
                >
                  Pesquisar no {link.nome}
                  <ExternalLink size={15} className="shrink-0 text-cyan-300" />
                </a>
              ))}
            </div>
          </>
        ) : (
          <>
            <p className="mt-2 text-sm text-slate-400">
              Pesquise um país ou cidade primeiro para encontrar aluguéis no destino.
            </p>
            <button
              onClick={() => setTela("busca")}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-sky-500 px-3 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-400"
            >
              <Search size={16} /> Escolher destino
            </button>
          </>
        )}
      </aside>
    );
  }

  // ---------- quando há um local escolhido ----------
  if (local) {
    return (
      <aside className={caixa}>
        <button
          onClick={() => {
            onEscolher(null);
            setTela("menu");
          }}
          className="mb-3 flex items-center gap-2 text-sm text-slate-300 hover:text-white"
        >
          <ArrowLeft size={16} /> Voltar ao menu
        </button>

        <div className="mb-3 px-1">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-cyan-400">
            {ROTULO[local.tipo] || "Local"}
          </p>
          <h2 className="text-xl font-bold leading-tight">{local.nome}</h2>
          {(local.estado || local.pais) && (
            <p className="text-sm text-slate-400">
              {[local.estado, local.pais].filter(Boolean).join(", ")}
            </p>
          )}
        </div>

        <div className="border-t border-white/10 pt-2">
          {SECOES.map((s) => (
            <Item key={s.id} icone={s.icone} ativo={secao === s.id} onClick={() => onSecao(s.id)}>
              {s.nome}
            </Item>
          ))}
        </div>

        <Titulo>PLANEJE</Titulo>
        <Item icone={Plane} onClick={() => setTela("voos")}>Encontrar voos</Item>
        <Item icone={Home} onClick={() => setTela("alugueis")}>Aluguéis</Item>

        <div className="mt-auto border-t border-white/10 pt-3">
          <button
            onClick={onAlternarSalvo}
            aria-pressed={destinoSalvo}
            className={`flex w-full items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm transition ${
              destinoSalvo
                ? "border-cyan-400/40 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20"
                : "border-white/10 text-slate-200 hover:bg-white/10"
            }`}
          >
            {destinoSalvo ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}
            {destinoSalvo ? "Destino salvo · Remover" : "Salvar destino"}
          </button>
          {erroSalvos && <p className="mt-2 text-xs text-rose-300">{erroSalvos}</p>}
        </div>
      </aside>
    );
  }

  if (tela === "salvos") {
    return (
      <aside className={caixa}>
        <button
          onClick={() => setTela("menu")}
          className="mb-3 flex items-center gap-2 text-sm text-slate-300 hover:text-white"
        >
          <ArrowLeft size={16} /> Voltar
        </button>
        <h2 className="mb-1 text-lg font-bold">Destinos salvos</h2>
        <p className="mb-3 text-xs text-slate-400">Disponíveis neste navegador.</p>
        {erroSalvos && <p className="mb-3 text-sm text-rose-300">{erroSalvos}</p>}
        <div className="flex-1 space-y-2 overflow-y-auto">
          {salvos.length === 0 && !erroSalvos && (
            <p className="rounded-xl border border-white/10 p-3 text-sm text-slate-400">
              Você ainda não salvou nenhum destino. Abra um país ou cidade e toque em “Salvar destino”.
            </p>
          )}
          {salvos.map((destino) => (
            <div
              key={`${destino.tipo}-${destino.nome}-${destino.pais || ""}`}
              className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 p-2"
            >
              <button
                onClick={() => onEscolher({ ...destino, origem: "busca" })}
                className="flex min-w-0 flex-1 items-center gap-2 rounded-lg p-1 text-left hover:bg-white/10"
              >
                <MapPin size={16} className="shrink-0 text-cyan-400" />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{destino.nome}</span>
                  <span className="block truncate text-xs text-slate-400">
                    {ROTULO[destino.tipo] || "Local"}
                    {destino.estado || destino.pais
                      ? ` · ${[destino.estado, destino.pais].filter(Boolean).join(", ")}`
                      : ""}
                  </span>
                </span>
              </button>
              <button
                onClick={() => onRemoverSalvo(destino)}
                aria-label={`Remover ${destino.nome} dos destinos salvos`}
                title="Remover dos destinos salvos"
                className="rounded-lg p-2 text-slate-400 hover:bg-rose-500/10 hover:text-rose-300"
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
      </aside>
    );
  }

  // ---------- pesquisa ----------
  if (tela === "busca") {
    return (
      <aside className={caixa}>
        <button
          onClick={() => {
            setTela("menu");
            setConsulta("");
          }}
          className="mb-3 flex items-center gap-2 text-sm text-slate-300 hover:text-white"
        >
          <ArrowLeft size={16} /> Voltar
        </button>

        <input
          autoFocus
          value={consulta}
          onChange={(e) => {
            const valor = e.target.value;
            setConsulta(valor);
            setResultados([]);
            setErroBusca("");
            setBuscando(valor.trim().length >= 2);
          }}
          placeholder="Digite um país, cidade ou estado"
          className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-400"
        />

        <div className="mt-3 flex-1 overflow-y-auto">
          {buscando && <p className="px-2 py-2 text-sm text-slate-400">Buscando...</p>}
          {!buscando && erroBusca && (
            <p className="px-2 py-2 text-sm text-rose-300">{erroBusca}</p>
          )}
          {!buscando && !erroBusca && consulta.trim().length >= 2 && lista.length === 0 && (
            <p className="px-2 py-2 text-sm text-slate-400">Nada encontrado.</p>
          )}
          {lista.map((r, i) => (
            <button
              key={`${r.tipo}-${r.nome}-${i}`}
              onClick={() => onEscolher({ ...r, origem: "busca" })}
              className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-white/10"
            >
              {r.bandeira ? (
                <img src={r.bandeira} alt="" className="h-5 w-7 rounded-sm object-cover" />
              ) : (
                <span className="flex h-5 w-7 items-center justify-center text-cyan-400">📍</span>
              )}
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{r.nome}</span>
                <span className="block truncate text-xs text-slate-400">
                  {ROTULO[r.tipo]}
                  {r.estado || r.pais ? ` · ${[r.estado, r.pais].filter(Boolean).join(", ")}` : ""}
                </span>
              </span>
            </button>
          ))}
        </div>
      </aside>
    );
  }

  // ---------- em breve ----------
  if (tela === "embreve") {
    return (
      <aside className={caixa}>
        <button
          onClick={() => setTela("menu")}
          className="mb-3 flex items-center gap-2 text-sm text-slate-300 hover:text-white"
        >
          <ArrowLeft size={16} /> Voltar
        </button>
        <h2 className="text-lg font-bold">{tituloEmBreve}</h2>
        <p className="mt-2 text-sm text-slate-400">Esta área será construída nas próximas etapas.</p>
      </aside>
    );
  }

  // ---------- menu principal ----------
  return (
    <aside className={caixa}>
      <Titulo>EXPLORE</Titulo>
      <button
        onClick={() => setTela("busca")}
        className="flex w-full items-center gap-3 rounded-xl bg-sky-500 px-3 py-3 text-sm font-semibold text-slate-950 hover:bg-sky-400"
      >
        <Search size={18} /> Pesquisar país ou cidade
      </button>

      <Titulo>DESCUBRA</Titulo>
      <Item icone={Sparkles} onClick={() => abrirEmBreve("Surpreenda-me")}>Surpreenda-me</Item>
      <Item icone={Bookmark} onClick={() => setTela("salvos")}>
        Destinos salvos{salvos.length > 0 ? ` (${salvos.length})` : ""}
      </Item>

      <Titulo>PLANEJE</Titulo>
      <Item icone={Plane} onClick={() => abrirEmBreve("Comparador de viagem")}>Comparador de viagem</Item>
      <Item icone={Plane} onClick={encontrarVoos}>Encontrar voos</Item>
      <Item icone={Home} onClick={() => setTela("alugueis")}>Aluguéis</Item>
      <Item icone={Info} onClick={() => abrirEmBreve("Sobre o Voya / Guia rápido")}>Sobre o Voya / Guia rápido</Item>

      <div className="mt-auto border-t border-white/10 pt-3">
        <p className="mb-2 truncate px-2 text-xs text-slate-400">
          Conectado como <span className="text-cyan-200">{usuario.apelido}</span>
        </p>
        <button
          onClick={onSair}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-3 py-2.5 text-sm text-slate-300 hover:bg-white/10 hover:text-white"
        >
          <LogOut size={16} /> Sair
        </button>
      </div>
    </aside>
  );
}
