"use client";
import { useEffect, useState } from "react";
import { CalendarDays, CloudSun, Droplets, MapPin, Thermometer, Wind, X } from "lucide-react";

export default function Ficha({ local, secao, onFechar }) {
  const [resultado, setResultado] = useState(null);
  const [dataClima, setDataClima] = useState("");
  const chave = `${local.tipo}-${local.nome}-${local.pais || ""}-${secao}-${dataClima}`;

  useEffect(() => {
    let cancelado = false;
    const params = new URLSearchParams({
      nome: local.nome,
      tipo: local.tipo,
      pais: local.pais || "",
      estado: local.estado || "",
      secao,
    });
    if (local.nomeIngles) params.set("nomeIngles", local.nomeIngles);
    if (Number.isFinite(local.lat) && Number.isFinite(local.lng)) {
      params.set("lat", String(local.lat));
      params.set("lng", String(local.lng));
    }
    if (secao === "clima") params.set("data", dataClima);

    fetch(`/api/local?${params}`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.erro || "Não foi possível carregar esta seção.");
        return d;
      })
      .then((d) => {
        if (!cancelado) setResultado({ chave, dados: d });
      })
      .catch((erro) => {
        if (!cancelado) setResultado({ chave, erro: erro.message });
      });
    return () => {
      cancelado = true;
    };
  }, [local, secao, dataClima, chave]);

  const atual = resultado?.chave === chave ? resultado : null;
  const carregando = !atual;
  const dados = atual?.dados;

  return (
    <aside className="fixed right-4 top-4 bottom-4 z-30 w-[26rem] max-w-[calc(100vw-2rem)] overflow-y-auto rounded-2xl border border-white/10 bg-slate-950/80 p-5 text-white backdrop-blur">
      <button
        onClick={onFechar}
        className="absolute right-3 top-3 rounded-full bg-black/40 p-1.5 text-slate-300 hover:text-white"
        aria-label="Fechar"
      >
        <X size={16} />
      </button>

      {carregando && (
        <p className="pt-8 text-sm text-slate-400">Carregando informações...</p>
      )}

      {atual?.erro && (
        <div className="pt-8">
          <h2 className="text-lg font-bold">{local.nome}</h2>
          <p className="mt-2 text-sm text-rose-300">{atual.erro}</p>
        </div>
      )}

      {secao === "geral" && dados && (
        <div>
          {dados.imagem && (
            <img
              src={dados.imagem}
              alt={dados.titulo}
              className="mb-4 h-48 w-full rounded-xl object-cover"
            />
          )}

          <h2 className="text-2xl font-bold">{dados.titulo}</h2>
          {dados.descricao && <p className="text-sm text-cyan-300">{dados.descricao}</p>}
          <p className="mt-3 text-sm leading-relaxed text-slate-200">{dados.resumo}</p>

          {dados.fotos?.length > 0 && (
            <>
              <h3 className="mb-2 mt-5 text-sm font-semibold uppercase tracking-widest text-slate-400">
                Fotos
              </h3>
              <div className="flex gap-3 overflow-x-auto pb-2">
                {dados.fotos.map((f, i) => (
                  <figure key={i} className="w-48 shrink-0">
                    <img
                      src={f.url}
                      alt={f.legenda || `Foto de ${dados.titulo}`}
                      loading="lazy"
                      className="h-32 w-full rounded-lg bg-white/5 object-cover"
                    />
                    {f.legenda && (
                      <figcaption className="mt-1 text-xs leading-relaxed text-slate-400">
                        {f.legenda}
                      </figcaption>
                    )}
                  </figure>
                ))}
              </div>
            </>
          )}

          <p className="mt-5 text-xs text-slate-500">
            Texto e fotos:{" "}
            <a href={dados.link} target="_blank" rel="noreferrer" className="underline">
              Wikipédia / Wikimedia Commons
            </a>
          </p>
        </div>
      )}

      {secao !== "geral" && dados?.tipo === "clima" && (
        <div className="pt-8">
          <div className="mb-5 flex items-center gap-2 text-cyan-300">
            <CloudSun size={20} />
            <h2 className="text-xl font-bold">Clima em {local.nome}</h2>
          </div>

          <label className="mb-5 block text-sm text-slate-300">
            <span className="mb-2 flex items-center gap-2">
              <CalendarDays size={16} /> Data da viagem
            </span>
            <input
              type="date"
              value={dataClima || dados.data}
              min={dados.primeiraData}
              max={dados.ultimaData}
              onChange={(e) => setDataClima(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white"
            />
          </label>

          <section className="rounded-xl border border-white/10 bg-white/5 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
              Previsão para a data escolhida
            </p>
            <p className="text-sm text-slate-400">
              {new Date(`${dados.data}T12:00:00`).toLocaleDateString("pt-BR", {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
            </p>
            <p className="mt-2 text-lg font-semibold">{dados.descricao}</p>
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <p className="flex items-center gap-2">
                <Thermometer size={16} className="text-rose-300" />
                Máx. {dados.maxima}°C · mín. {dados.minima}°C
              </p>
              <p className="flex items-center gap-2">
                <Droplets size={16} className="text-sky-300" />
                Chuva: {dados.chanceChuva == null ? "—" : `${dados.chanceChuva}%`}
              </p>
            </div>
          </section>
          {dados.atual && (
            <section className="mt-3 rounded-xl border border-cyan-400/20 bg-cyan-400/5 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                Condições atuais
                {dados.atual.observadoEm && (
                  <> · {dados.atual.observadoEm.slice(11, 16)} no horário local</>
                )}
              </p>
              <p className="mt-2 text-sm text-slate-200">
                {dados.atual.descricao} · {dados.atual.temperatura}°C
                {dados.atual.sensacao != null
                  ? ` (sensação ${dados.atual.sensacao}°C)`
                  : ""}
              </p>
              <div className="mt-3 grid grid-cols-2 gap-3 text-sm text-slate-300">
                <p>Umidade: {dados.atual.umidade}%</p>
                <p className="flex items-center gap-2">
                  <Wind size={16} className="text-cyan-300" />
                  Vento: {dados.atual.vento} km/h
                </p>
              </div>
            </section>
          )}
          <p className="mt-3 flex items-center gap-1 text-xs text-slate-500">
            <MapPin size={13} /> Horário local: {dados.timezone}. A previsão cobre hoje e os próximos 15 dias.
          </p>
          <p className="mt-4 text-xs text-slate-500">
            Dados meteorológicos:{" "}
            <a href="https://open-meteo.com/" target="_blank" rel="noreferrer" className="underline">
              Open-Meteo
            </a>
          </p>
        </div>
      )}

      {secao !== "geral" && dados?.itens && (
        <div className="pt-8">
          <h2 className="mb-1 text-xl font-bold">
            {secao === "comida" && `Comidas típicas de ${local.nome}`}
            {secao === "curiosidades" && `Curiosidades sobre ${local.nome}`}
            {secao === "pontos" && `Lugares para conhecer em ${local.nome}`}
          </h2>
          <p className="mb-4 text-xs text-slate-400">
            Informações e imagens da Wikipédia / Wikimedia Commons
          </p>
          <div className="space-y-4">
            {dados.itens.map((item) => (
              <article
                key={item.link || item.titulo}
                className="overflow-hidden rounded-xl border border-white/10 bg-white/5"
              >
                {item.imagem && (
                  <img
                    src={item.imagem}
                    alt={item.titulo}
                    loading="lazy"
                    className="h-40 w-full bg-white/5 object-cover"
                  />
                )}
                <div className="p-3">
                  <h3 className="font-semibold">{item.titulo}</h3>
                  {item.descricao && (
                    <p className="mt-2 text-sm leading-relaxed text-slate-300">
                      {item.descricao}
                    </p>
                  )}
                  {item.link && (
                    <a
                      href={item.link}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-3 inline-block text-xs text-cyan-300 underline"
                    >
                      Saiba mais
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
          <p className="mt-4 text-xs text-slate-500">
            Atrações:{" "}
            <a href="https://www.wikidata.org/" target="_blank" rel="noreferrer" className="underline">
              Wikidata
            </a>
            {" · "}Fotos:{" "}
            <a href="https://commons.wikimedia.org/" target="_blank" rel="noreferrer" className="underline">
              Wikimedia Commons
            </a>
          </p>
        </div>
      )}
    </aside>
  );
}
