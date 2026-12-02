import { readFile } from "node:fs/promises";
import { join } from "node:path";

let paisesPromise;

function normalizar(texto) {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR");
}

async function carregarPaises() {
  paisesPromise ??= readFile(
    join(process.cwd(), "public/dados/paises.geojson"),
    "utf8"
  ).then((arquivo) => JSON.parse(arquivo));

  const geojson = await paisesPromise;
  return geojson.features;
}

function buscarPaises(features, consulta) {
  const q = normalizar(consulta);

  return features
    .map((feature) => {
      const p = feature.properties;
      const nomes = [
        p.NAME_PT,
        p.ADMIN,
        p.NAME,
        p.NAME_LONG,
        p.NAME_EN,
        p.NAME_ES,
        p.FORMAL_EN,
      ].filter(Boolean);

      return { p, nomes };
    })
    .filter(({ nomes }) => nomes.some((nome) => normalizar(nome).includes(q)))
    .sort(
      (a, b) =>
        Number(!a.nomes.some((nome) => normalizar(nome) === q)) -
        Number(!b.nomes.some((nome) => normalizar(nome) === q))
    )
    .slice(0, 5)
    .map(({ p }) => ({
      tipo: "pais",
      nome: p.NAME_PT || p.ADMIN || p.NAME,
      nomeIngles: p.NAME_EN || p.ADMIN,
      codigoPais: p.ISO_A2_EH && p.ISO_A2_EH !== "-99" ? p.ISO_A2_EH : null,
      lat: p.LABEL_Y,
      lng: p.LABEL_X,
      continente: p.CONTINENT,
    }));
}

export async function GET(request) {
  const q = new URL(request.url).searchParams.get("q")?.trim();
  if (!q || q.length < 2) return Response.json([]);

  const paises = buscarPaises(await carregarPaises(), q);

  let lugares = [];
  try {
    const resposta = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=8&language=pt&format=json`
    );
    if (!resposta.ok) {
      throw new Error(`Open-Meteo respondeu com HTTP ${resposta.status}`);
    }

    const dados = await resposta.json();
    lugares = (dados.results || [])
      .filter((local) => local.feature_code !== "PCLI")
      .map((local) => ({
        tipo: local.feature_code?.startsWith("ADM1") ? "estado" : "cidade",
        nome: local.name,
        estado: local.admin1,
        pais: local.country,
        codigoPais: local.country_code,
        lat: local.latitude,
        lng: local.longitude,
      }));
  } catch (erro) {
    console.error("Erro ao buscar cidades e estados:", erro);
    if (paises.length === 0) {
      return Response.json(
        { erro: "Não foi possível concluir a busca. Tente novamente." },
        { status: 502 }
      );
    }
  }

  return Response.json([...paises, ...lugares]);
}
