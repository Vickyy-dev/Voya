"use client";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Plane } from "lucide-react";
import Estrelas from "@/components/Estrelas";
import Painel from "@/components/Painel";
import Ficha from "@/components/Ficha";
import AcessoLocal from "@/components/AcessoLocal";
import {
  encerrarSessaoLocal,
  lerContasLocais,
  obterSessaoLocal,
} from "@/lib/autenticacao-local";

const Globo = dynamic(() => import("@/components/Globo"), { ssr: false });

const CHAVE_DESTINOS_SALVOS = "voya:destinos-salvos";

function chaveDoLocal(local) {
  return [local.tipo, local.nome, local.pais || ""].join("|").toLocaleLowerCase("pt-BR");
}

export default function Home() {
  const [local, setLocal] = useState(null);
  const [secao, setSecao] = useState("geral");
  const [usuario, setUsuario] = useState(null);
  const [temContas, setTemContas] = useState(false);
  const [acessoCarregado, setAcessoCarregado] = useState(false);
  const [erroAcesso, setErroAcesso] = useState("");
  const [salvos, setSalvos] = useState([]);
  const [erroSalvos, setErroSalvos] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const contas = lerContasLocais();
        setTemContas(contas.length > 0);
        setUsuario(obterSessaoLocal());
        setErroAcesso("");
      } catch (erro) {
        console.error("Não foi possível restaurar a sessão local:", erro);
        setErroAcesso(
          "Não foi possível ler as contas salvas. Os dados locais podem estar inválidos ou indisponíveis."
        );
      } finally {
        setAcessoCarregado(true);
      }

      try {
        const armazenados = window.localStorage.getItem(CHAVE_DESTINOS_SALVOS);
        if (armazenados) {
          const destinos = JSON.parse(armazenados);
          if (
            !Array.isArray(destinos) ||
            destinos.some(
              (destino) =>
                !destino ||
                typeof destino.nome !== "string" ||
                typeof destino.tipo !== "string"
            )
          ) {
            throw new Error("A lista de destinos salvos não é válida.");
          }
          setSalvos(destinos);
        }
      } catch (erro) {
        console.error("Não foi possível carregar os destinos salvos:", erro);
        setErroSalvos("Não foi possível acessar os destinos salvos neste navegador.");
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  function entrar(perfil) {
    setTemContas(true);
    setUsuario(perfil);
    setErroAcesso("");
  }

  function sair() {
    try {
      encerrarSessaoLocal();
      setUsuario(null);
      setLocal(null);
      setSecao("geral");
    } catch (erro) {
      console.error("Não foi possível encerrar a sessão:", erro);
      setErroAcesso("Não foi possível encerrar a sessão neste navegador.");
    }
  }

  if (!acessoCarregado) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-sm text-slate-300">
        Carregando acesso...
      </main>
    );
  }

  if (!usuario) {
    return (
      <main
        className="relative min-h-screen overflow-hidden"
        style={{ background: "radial-gradient(ellipse at center, #1e1b4b 0%, #020617 70%)" }}
      >
        <Estrelas />
        <AcessoLocal
          temContas={temContas}
          erroInicial={erroAcesso}
          onEntrar={entrar}
          onTentarNovamente={() => window.location.reload()}
        />
      </main>
    );
  }

  function escolher(l) {
    setLocal(l);
    setSecao("geral");
  }

  function atualizarSalvos(novosSalvos) {
    try {
      window.localStorage.setItem(CHAVE_DESTINOS_SALVOS, JSON.stringify(novosSalvos));
      setSalvos(novosSalvos);
      setErroSalvos("");
    } catch (erro) {
      console.error("Não foi possível atualizar os destinos salvos:", erro);
      setErroSalvos("Não foi possível salvar neste navegador. Verifique o espaço disponível.");
    }
  }

  function alternarSalvo() {
    if (!local) return;
    const chave = chaveDoLocal(local);
    const jaSalvo = salvos.some((destino) => chaveDoLocal(destino) === chave);
    const novosSalvos = jaSalvo
      ? salvos.filter((destino) => chaveDoLocal(destino) !== chave)
      : [...salvos, { ...local, origem: undefined }];
    atualizarSalvos(novosSalvos);
  }

  function removerSalvo(destino) {
    const chave = chaveDoLocal(destino);
    atualizarSalvos(salvos.filter((item) => chaveDoLocal(item) !== chave));
  }

  const destinoSalvo =
    local && salvos.some((destino) => chaveDoLocal(destino) === chaveDoLocal(local));

  return (
    <main
      className="relative min-h-screen overflow-hidden text-white"
      style={{ background: "radial-gradient(ellipse at center, #1e1b4b 0%, #020617 70%)" }}
    >
      <Estrelas />

      <Painel
        local={local}
        secao={secao}
        onSecao={setSecao}
        onEscolher={escolher}
        salvos={salvos}
        erroSalvos={erroSalvos}
        destinoSalvo={Boolean(destinoSalvo)}
        onAlternarSalvo={alternarSalvo}
        onRemoverSalvo={removerSalvo}
        usuario={usuario}
        onSair={sair}
      />

      {local && (
        <Ficha
          key={`${local.tipo}-${local.nome}-${local.pais ?? ""}`}
          local={local}
          secao={secao}
          onFechar={() => setLocal(null)}
        />
      )}

      <div className="relative z-10 flex min-h-screen flex-col items-center justify-center">
        <h1 className="voya-title mb-1 text-6xl font-semibold" data-text="Voya">
          Voya
        </h1>
        <p className="mb-2 flex items-center gap-2 text-sm tracking-wide text-slate-300">
          {usuario.apelido}, para onde vamos?
          <Plane aria-hidden="true" className="h-4 w-4 text-sky-300" />
        </p>
        <Globo onSelecionar={escolher} destino={local} />
      </div>
    </main>
  );
}
