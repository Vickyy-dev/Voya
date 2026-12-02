"use client";
import { useState } from "react";
import { LockKeyhole, LogIn, UserPlus } from "lucide-react";
import { cadastrarContaLocal, entrarNaContaLocal, validarSenhaLocal } from "@/lib/autenticacao-local";

const CAMPO =
  "w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-400";

export default function AcessoLocal({ temContas, erroInicial, onEntrar, onTentarNovamente }) {
  const [modo, setModo] = useState(temContas ? "entrar" : "cadastrar");
  const [nome, setNome] = useState("");
  const [sobrenome, setSobrenome] = useState("");
  const [apelido, setApelido] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [processando, setProcessando] = useState(false);

  const senhaValida = validarSenhaLocal(senha);

  async function enviar(evento) {
    evento.preventDefault();
    setErro("");
    setProcessando(true);
    try {
      const perfil =
        modo === "cadastrar"
          ? await cadastrarContaLocal({ nome, sobrenome, apelido, senha })
          : await entrarNaContaLocal({ apelido, senha });
      onEntrar(perfil);
    } catch (falha) {
      console.error("Não foi possível concluir o acesso à conta:", falha);
      setErro(falha.message || "Não foi possível concluir o acesso. Tente novamente.");
    } finally {
      setProcessando(false);
    }
  }

  function trocarModo(novoModo) {
    setModo(novoModo);
    setErro("");
    setSenha("");
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-y-auto px-4 py-10 text-white">
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: "radial-gradient(ellipse at center, #1e1b4b 0%, #020617 70%)" }}
      />
      <section className="relative z-10 w-full max-w-md rounded-2xl border border-white/10 bg-slate-950/80 p-6 shadow-2xl backdrop-blur">
        <h1 className="voya-title text-center text-5xl font-semibold" data-text="Voya">
          Voya
        </h1>
        <p className="mt-1 text-center text-sm text-slate-300">Para onde vamos?</p>
        <div className="mb-5 mt-6 flex items-center gap-2 text-cyan-300">
          {modo === "cadastrar" ? <UserPlus size={19} /> : <LogIn size={19} />}
          <h2 className="text-lg font-semibold">
            {modo === "cadastrar" ? "Crie sua conta para continuar" : "Entre para continuar"}
          </h2>
        </div>

        {erroInicial ? (
          <div role="alert" className="text-sm text-rose-300">
            <p>{erroInicial}</p>
            <button onClick={onTentarNovamente} className="mt-3 underline">
              Tentar novamente
            </button>
          </div>
        ) : (
          <form onSubmit={enviar} className="space-y-3">
            {modo === "cadastrar" && (
              <>
                <label className="block">
                  <span className="mb-1 block text-xs text-slate-300">Nome</span>
                  <input
                    autoComplete="given-name"
                    required
                    maxLength={60}
                    value={nome}
                    onChange={(evento) => setNome(evento.target.value)}
                    placeholder="Seu nome"
                    className={CAMPO}
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs text-slate-300">Sobrenome</span>
                  <input
                    autoComplete="family-name"
                    required
                    maxLength={80}
                    value={sobrenome}
                    onChange={(evento) => setSobrenome(evento.target.value)}
                    placeholder="Seu sobrenome"
                    className={CAMPO}
                  />
                </label>
              </>
            )}

            <label className="block">
              <span className="mb-1 block text-xs text-slate-300">Apelido</span>
              <input
                autoComplete="username"
                required
                maxLength={30}
                value={apelido}
                onChange={(evento) => setApelido(evento.target.value)}
                placeholder="Como quer ser chamado?"
                className={CAMPO}
              />
            </label>

            <label className="block">
              <span className="mb-1 flex items-center gap-1 text-xs text-slate-300">
                <LockKeyhole size={13} /> Senha
              </span>
              <input
                autoComplete={modo === "cadastrar" ? "new-password" : "current-password"}
                required
                maxLength={6}
                minLength={6}
                value={senha}
                onChange={(evento) => setSenha(evento.target.value)}
                placeholder="6 caracteres"
                type="password"
                className={CAMPO}
              />
            </label>

            {modo === "cadastrar" && (
              <p className={`text-xs ${senhaValida ? "text-emerald-300" : "text-slate-400"}`}>
                Use exatamente 6 caracteres, incluindo maiúscula, minúscula e símbolo especial.
                Números são permitidos.
              </p>
            )}

            {erro && (
              <p role="alert" className="text-sm text-rose-300">
                {erro}
              </p>
            )}

            <button
              type="submit"
              disabled={processando}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-wait disabled:opacity-60"
            >
              {modo === "cadastrar" ? <UserPlus size={17} /> : <LogIn size={17} />}
              {processando
                ? "Aguarde..."
                : modo === "cadastrar"
                  ? "Criar conta e entrar"
                  : "Entrar"}
            </button>
          </form>
        )}

        {!erroInicial && (
          <p className="mt-5 text-center text-sm text-slate-400">
            {modo === "cadastrar" ? "Já tem uma conta?" : "Ainda não tem uma conta?"}{" "}
            <button
              type="button"
              onClick={() => trocarModo(modo === "cadastrar" ? "entrar" : "cadastrar")}
              className="font-medium text-cyan-300 underline underline-offset-2"
            >
              {modo === "cadastrar" ? "Fazer login" : "Cadastre-se"}
            </button>
          </p>
        )}
        <p className="mt-5 border-t border-white/10 pt-4 text-xs leading-relaxed text-slate-500">
          Protótipo local: as contas ficam somente neste navegador e não são uma autenticação segura
          para um site publicado ou compartilhado.
        </p>
      </section>
    </main>
  );
}
