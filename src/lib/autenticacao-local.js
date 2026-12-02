const CHAVE_CONTAS = "voya:contas:v1";
const CHAVE_SESSAO = "voya:sessao:v1";
const ITERACOES = 310000;

function normalizarApelido(apelido) {
  return apelido.trim().toLocaleLowerCase("pt-BR");
}

function validarConta(conta) {
  return (
    conta &&
    typeof conta.nome === "string" &&
    typeof conta.sobrenome === "string" &&
    typeof conta.apelido === "string" &&
    typeof conta.salt === "string" &&
    typeof conta.hashSenha === "string"
  );
}

export function lerContasLocais() {
  const armazenadas = window.localStorage.getItem(CHAVE_CONTAS);
  if (!armazenadas) return [];

  const contas = JSON.parse(armazenadas);
  if (!Array.isArray(contas) || contas.some((conta) => !validarConta(conta))) {
    throw new Error("Os dados das contas salvas estão inválidos neste navegador.");
  }
  return contas;
}

function perfilPublico(conta) {
  return {
    nome: conta.nome,
    sobrenome: conta.sobrenome,
    apelido: conta.apelido,
  };
}

function bytesParaHex(bytes) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function derivarHash(senha, saltHex) {
  const senhaBytes = new TextEncoder().encode(senha);
  const salt = Uint8Array.from(
    saltHex.match(/.{2}/g) || [],
    (byte) => Number.parseInt(byte, 16)
  );
  const chave = await window.crypto.subtle.importKey(
    "raw",
    senhaBytes,
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await window.crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: ITERACOES },
    chave,
    256
  );
  return bytesParaHex(new Uint8Array(bits));
}

export function validarSenhaLocal(senha) {
  return (
    senha.length === 6 &&
    /[A-Z]/.test(senha) &&
    /[a-z]/.test(senha) &&
    /[^A-Za-z0-9]/.test(senha)
  );
}

export function obterSessaoLocal() {
  const sessao = window.sessionStorage.getItem(CHAVE_SESSAO);
  if (!sessao) return null;

  const dados = JSON.parse(sessao);
  if (!dados || typeof dados.apelido !== "string") {
    throw new Error("A sessão salva está inválida.");
  }

  const conta = lerContasLocais().find(
    (item) => normalizarApelido(item.apelido) === normalizarApelido(dados.apelido)
  );
  if (!conta) {
    window.sessionStorage.removeItem(CHAVE_SESSAO);
    return null;
  }
  return perfilPublico(conta);
}

function iniciarSessao(conta) {
  window.sessionStorage.setItem(
    CHAVE_SESSAO,
    JSON.stringify({ apelido: conta.apelido })
  );
  return perfilPublico(conta);
}

export async function cadastrarContaLocal({ nome, sobrenome, apelido, senha }) {
  const dados = {
    nome: nome.trim(),
    sobrenome: sobrenome.trim(),
    apelido: apelido.trim(),
  };

  if (!dados.nome || !dados.sobrenome || !dados.apelido || !senha) {
    throw new Error("Preencha todos os campos para criar sua conta.");
  }
  if (!validarSenhaLocal(senha)) {
    throw new Error(
      "A senha deve ter exatamente 6 caracteres, com uma maiúscula, uma minúscula e um símbolo."
    );
  }

  const contas = lerContasLocais();
  if (
    contas.some(
      (conta) => normalizarApelido(conta.apelido) === normalizarApelido(dados.apelido)
    )
  ) {
    throw new Error("Esse apelido já está cadastrado. Escolha outro.");
  }

  const saltBytes = window.crypto.getRandomValues(new Uint8Array(16));
  const salt = bytesParaHex(saltBytes);
  const conta = {
    ...dados,
    salt,
    hashSenha: await derivarHash(senha, salt),
  };
  window.localStorage.setItem(CHAVE_CONTAS, JSON.stringify([...contas, conta]));
  return iniciarSessao(conta);
}

export async function entrarNaContaLocal({ apelido, senha }) {
  const conta = lerContasLocais().find(
    (item) => normalizarApelido(item.apelido) === normalizarApelido(apelido)
  );
  if (!conta || !senha || (await derivarHash(senha, conta.salt)) !== conta.hashSenha) {
    throw new Error("Apelido ou senha incorretos.");
  }
  return iniciarSessao(conta);
}

export function encerrarSessaoLocal() {
  window.sessionStorage.removeItem(CHAVE_SESSAO);
}
