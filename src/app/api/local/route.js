import { readFile } from "node:fs/promises";
import { join } from "node:path";

const CABECALHO = {
  "User-Agent": "Voya/1.0 (projeto de faculdade)",
};

let geojsonPromise;

async function pegarJson(url) {
  const r = await fetch(url, { headers: CABECALHO });
  if (!r.ok) throw new Error(`A fonte externa respondeu com HTTP ${r.status}`);
  return r.json();
}

async function acharTitulo(consulta) {
  const d = await pegarJson(
    `https://pt.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(consulta)}&srlimit=1&format=json`
  );
  return d?.query?.search?.[0]?.title ?? null;
}

function resumoDe(titulo) {
  return pegarJson(
    `https://pt.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(titulo)}`
  );
}

function ampliar(url, px) {
  if (!url) return url;
  const completa = (url.startsWith("//") ? `https:${url}` : url).replace(
    "https://thumb.wikimedia.org/",
    "https://upload.wikimedia.org/"
  );
  return px ? completa.replace(/\/\d+px-/, `/${px}px-`) : completa;
}

function normalizar(texto) {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR");
}

async function buscarArtigos(consulta, nomesLocal, secao, limite = 6) {
  const url = new URL("https://pt.wikipedia.org/w/api.php");
  url.search = new URLSearchParams({
    action: "query",
    generator: "search",
    gsrsearch: consulta,
    gsrlimit: String(limite * 5),
    prop: "pageimages|extracts|info",
    inprop: "url",
    piprop: "thumbnail",
    pithumbsize: "640",
    exintro: "1",
    explaintext: "1",
    format: "json",
  }).toString();

  const dados = await pegarJson(url.toString());
  const nomes = nomesLocal.filter(Boolean).map(normalizar);
  const filtrosTitulo = {
    comida: /culin|prato|sopa|comida|alimento|gastronom|food|cuisine|borsch|borscht|estrogonofe|salada|pelmeni|blini|sushi|peremech|feijoada|moqueca|paella|kebab|taco|kimchi|curry|pierogi|schnitzel|galinhada|acaraje|vatapa|pamonha|barreado|churrasco|pao de queijo|tacaca|beiju|bolinho|bife a cavalo|cuscuz|chachlik|stroganina/,
    curiosidades: /cultura|culture|historia|history|imper|czar|arte|literatura|língua|lingua|geografia|geography|popula|tradi|festival|curios/,
    pontos: /turis|lago|parque|cidade|catedral|museu|palácio|palacio|castelo|monumento|praça|praca|templo|baical|baikal|moscovo|petersburgo|kremlin|reserva|patrimônio|patrimonio|rio|montanha|catarina|cristo|corcovado|iguacu|cataratas/,
  };
  const nomesPratos = /borsch|borscht|estrogonofe|salada|pelmeni|blini|sushi|peremech|feijoada|moqueca|paella|kebab|taco|kimchi|curry|pierogi|schnitzel|galinhada|acaraje|vatapa|pamonha|barreado|churrasco|pao de queijo|tacaca|beiju|bolinho|bife a cavalo|cuscuz|chachlik|stroganina/;

  return Object.values(dados.query?.pages || {})
    .sort((a, b) => a.index - b.index)
    .filter((pagina) => {
      const texto = normalizar(`${pagina.title} ${pagina.extract || ""}`);
      const titulo = normalizar(pagina.title);
      const tituloTemPais = nomes.some((nome) => titulo.includes(nome));
      const inicioDoTexto = normalizar((pagina.extract || "").slice(0, 400));
      const paisNoInicio = nomes.some((nome) => inicioDoTexto.includes(nome));
      const tituloEhAtracao = /lago|parque|cidade|catedral|museu|palacio|castelo|monumento|praca|templo|baical|baikal|moscovo|petersburgo|kremlin|reserva|rio|montanha|cristo|corcovado|iguacu|cataratas/.test(titulo);
      const relevanteParaComida =
        (tituloTemPais && /culin|gastronom|cuisine/.test(titulo)) ||
        (nomesPratos.test(titulo) && paisNoInicio);
      return (
        nomes.some((nome) => texto.includes(nome)) &&
        filtrosTitulo[secao].test(titulo) &&
        (secao !== "comida" || relevanteParaComida) &&
        (secao !== "curiosidades" || tituloTemPais) &&
        (secao !== "pontos" || tituloTemPais || (tituloEhAtracao && paisNoInicio)) &&
        titulo !== normalizar(nomesLocal[0])
      );
    })
    .slice(0, limite)
    .map((pagina) => ({
      titulo: pagina.title,
      descricao: pagina.extract?.trim() || "",
      imagem: ampliar(pagina.thumbnail?.source),
      link: pagina.fullurl,
    }));
}

async function carregarGeojson() {
  geojsonPromise ??= readFile(
    join(process.cwd(), "public/dados/paises.geojson"),
    "utf8"
  ).then((arquivo) => JSON.parse(arquivo));
  return geojsonPromise;
}

async function idWikidataDoPais(nome, nomeIngles) {
  const geojson = await carregarGeojson();
  const buscas = [nome, nomeIngles].filter(Boolean).map(normalizar);
  const pais = geojson.features.find((feature) => {
    const p = feature.properties;
    return [p.NAME_PT, p.ADMIN, p.NAME, p.NAME_EN, p.NAME_ES]
      .filter(Boolean)
      .some((valor) => buscas.includes(normalizar(valor)));
  });
  const id = pais?.properties?.WIKIDATAID;
  return typeof id === "string" && /^Q\d+$/.test(id) ? id : null;
}

async function buscarAtracoesWikidata(nome, nomeIngles) {
  const idPais = await idWikidataDoPais(nome, nomeIngles);
  if (!idPais) return [];

  const consulta = `
    SELECT ?item ?itemLabel ?itemDescription ?article ?links (SAMPLE(?photo) AS ?image) WHERE {
      ?item wdt:P17 wd:${idPais};
        wdt:P18 ?photo;
        wdt:P31 ?kind;
        wikibase:sitelinks ?links.
      VALUES ?kind { wd:Q570116 wd:Q839954 wd:Q4989906 }
      OPTIONAL {
        ?article schema:about ?item;
          schema:isPartOf <https://pt.wikipedia.org/>.
      }
      SERVICE wikibase:label { bd:serviceParam wikibase:language "pt,en". }
    }
    GROUP BY ?item ?itemLabel ?itemDescription ?article ?links
    ORDER BY DESC(?links) DESC(BOUND(?article)) ?itemLabel
    LIMIT 40
  `;
  const url = new URL("https://query.wikidata.org/sparql");
  url.searchParams.set("query", consulta);
  const r = await fetch(url, {
    headers: {
      ...CABECALHO,
      Accept: "application/sparql-results+json",
    },
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) throw new Error(`Wikidata respondeu com HTTP ${r.status}`);
  const dados = await r.json();
  const vistos = new Set();

  return (dados.results?.bindings || [])
    .map((item) => {
      const idItem = item.item?.value?.split("/").at(-1);
      const titulo = item.itemLabel?.value;
      if (!idItem || !titulo || /^Q\d+$/.test(titulo) || vistos.has(idItem)) return null;
      vistos.add(idItem);
      return {
        titulo,
        descricao: item.itemDescription?.value || "",
        imagem: item.image?.value?.replace("http://", "https://"),
        link: item.article?.value || `https://www.wikidata.org/wiki/${idItem}`,
      };
    })
    .filter(Boolean)
    .slice(0, 8);
}

async function coordenadasPara({ nome, nomeIngles, lat, lng, tipo }) {
  if (Number.isFinite(lat) && Number.isFinite(lng)) return { lat, lng };

  if (tipo === "pais") {
    const geojson = await carregarGeojson();
    const pais = geojson.features.find((feature) => {
      const p = feature.properties;
      const nomes = [p.NAME_PT, p.ADMIN, p.NAME, p.NAME_EN, p.NAME_ES];
      return nomes.some(
        (valor) =>
          valor &&
          [nome, nomeIngles].filter(Boolean).some(
            (busca) => normalizar(valor) === normalizar(busca)
          )
      );
    });

    if (pais) {
      const p = pais.properties;
      if (Number.isFinite(p.LABEL_Y) && Number.isFinite(p.LABEL_X)) {
        return { lat: p.LABEL_Y, lng: p.LABEL_X };
      }
    }
  }

  const geo = await pegarJson(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(nome)}&count=1&language=pt&format=json`
  );
  const local = geo.results?.[0];
  if (!local) return null;
  return { lat: local.latitude, lng: local.longitude };
}

const ROTULOS_CLIMA = {
  0: "Céu limpo",
  1: "Predominantemente limpo",
  2: "Parcialmente nublado",
  3: "Nublado",
  45: "Nevoeiro",
  48: "Nevoeiro com geada",
  51: "Garoa leve",
  53: "Garoa moderada",
  55: "Garoa intensa",
  56: "Garoa congelante leve",
  57: "Garoa congelante intensa",
  61: "Chuva leve",
  63: "Chuva moderada",
  65: "Chuva intensa",
  66: "Chuva congelante leve",
  67: "Chuva congelante intensa",
  71: "Neve leve",
  73: "Neve moderada",
  75: "Neve intensa",
  77: "Grãos de neve",
  80: "Pancadas de chuva leves",
  81: "Pancadas de chuva moderadas",
  82: "Pancadas de chuva fortes",
  85: "Pancadas de neve leves",
  86: "Pancadas de neve fortes",
  95: "Trovoadas",
  96: "Trovoadas com granizo leve",
  99: "Trovoadas com granizo forte",
};

async function buscarClima({ nome, nomeIngles, tipo, lat, lng, data }) {
  try {
    const coordenadas = await coordenadasPara({ nome, nomeIngles, tipo, lat, lng });
    if (!coordenadas) {
      return Response.json(
        { erro: "Não encontrei as coordenadas deste local para consultar o clima." },
        { status: 404 }
      );
    }

    const url = new URL("https://api.open-meteo.com/v1/forecast");
    url.search = new URLSearchParams({
      latitude: String(coordenadas.lat),
      longitude: String(coordenadas.lng),
      daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
      current: "temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code",
      timezone: "auto",
      forecast_days: "16",
    }).toString();

    const resposta = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    if (!resposta.ok) {
      throw new Error(`Open-Meteo respondeu com HTTP ${resposta.status}`);
    }
    const dados = await resposta.json();
    if (!dados.daily?.time?.length || !dados.timezone) {
      return Response.json(
          { erro: "A previsão local não está disponível para este destino agora." },
          { status: 502 }
      );
    }

    const dia = data || dados.daily.time[0];
    const indiceDia = dados.daily.time.indexOf(dia);
    if (indiceDia < 0) {
      return Response.json(
          {
            erro: "A previsão está disponível somente para hoje e para os próximos 15 dias no horário local deste destino.",
          },
          { status: 422 }
      );
    }

    return Response.json({
      tipo: "clima",
      local: nome,
      data: dia,
      primeiraData: dados.daily.time[0],
      ultimaData: dados.daily.time.at(-1),
      timezone: dados.timezone,
      descricao:
          ROTULOS_CLIMA[dados.daily.weather_code[indiceDia]] || "Condição variável",
      maxima: dados.daily.temperature_2m_max[indiceDia],
      minima: dados.daily.temperature_2m_min[indiceDia],
      chanceChuva: dados.daily.precipitation_probability_max?.[indiceDia] ?? null,
      atual: dados.current
          ? {
            temperatura: dados.current.temperature_2m,
            sensacao: dados.current.apparent_temperature,
            umidade: dados.current.relative_humidity_2m,
            vento: dados.current.wind_speed_10m,
            descricao:
              ROTULOS_CLIMA[dados.current.weather_code] || "Condição variável",
            observadoEm: dados.current.time,
          }
          : null,
      coordenadas,
    });
  } catch (erro) {
    console.error("Erro ao consultar a previsão do tempo:", erro);
    return Response.json(
      { erro: "Não foi possível carregar o clima agora. Tente novamente." },
      { status: 502 }
    );
  }
}

async function buscarSecao({ secao, nome, nomeIngles, tipo, lat, lng, data }) {
  if (secao === "clima") {
    return buscarClima({ nome, nomeIngles, tipo, lat, lng, data });
  }

  const termos = {
    comida: `pratos típicos ${nome}`,
    curiosidades: `Cultura da ${nome} História da ${nome} ${nomeIngles || ""}`,
    pontos: `pontos turísticos lugares famosos ${nome} ${nomeIngles || ""}`,
  };
  const nomesLocal = [nome, nomeIngles].filter(Boolean);

  try {
    if (secao === "pontos" && tipo === "pais") {
      try {
        const atracoes = await buscarAtracoesWikidata(nome, nomeIngles);
        if (atracoes.length) {
          return Response.json({ tipo: secao, itens: atracoes });
        }
      } catch (erro) {
        console.error("Erro ao consultar atrações no Wikidata; tentando Wikipédia:", erro);
      }
    }

    const itens = await buscarArtigos(termos[secao], nomesLocal, secao);
    if (!itens.length) {
      return Response.json(
        { erro: "Não encontrei informações confiáveis para esta seção neste local." },
        { status: 404 }
      );
    }
    return Response.json({ tipo: secao, itens });
  } catch (erro) {
    console.error(`Erro ao buscar conteúdo da seção ${secao}:`, erro);
    return Response.json(
      { erro: "Não foi possível carregar esta seção agora. Tente novamente." },
      { status: 502 }
    );
  }
}

export async function GET(request) {
  const p = new URL(request.url).searchParams;
  const nome = p.get("nome");
  const tipo = p.get("tipo") || "pais";
  const pais = p.get("pais") || "";
  const estado = p.get("estado") || "";
  const secao = p.get("secao") || "geral";
  const nomeIngles = p.get("nomeIngles") || "";
  const lat = p.has("lat") ? Number(p.get("lat")) : Number.NaN;
  const lng = p.has("lng") ? Number(p.get("lng")) : Number.NaN;
  const data = p.get("data") || "";

  if (!nome) return Response.json({ erro: "Faltou o nome." }, { status: 400 });
  if (!["geral", "comida", "curiosidades", "pontos", "clima"].includes(secao)) {
    return Response.json({ erro: "Seção inválida." }, { status: 400 });
  }
  if (secao !== "geral") {
    return buscarSecao({ secao, nome, nomeIngles, tipo, lat, lng, data });
  }

  try {
  let dados = null;

  if (tipo === "pais" || tipo === "continente") {
    dados = await resumoDe(nome);
    if (!dados || dados.type === "disambiguation" || !dados.extract) {
      const t = await acharTitulo(`${nome} ${tipo === "pais" ? "país" : "continente"}`);
      if (t) dados = await resumoDe(t);
    }
  } else {
    const t = await acharTitulo(`${nome} ${estado} ${pais}`.trim());
    if (t) dados = await resumoDe(t);
  }

  if (!dados || !dados.extract) {
    return Response.json({ erro: "Não encontrei informações." }, { status: 404 });
  }

  const midia = await pegarJson(
    `https://pt.wikipedia.org/api/rest_v1/page/media-list/${encodeURIComponent(dados.title)}`
  );

  const fotos = (midia?.items || [])
    .filter((i) => i.type === "image" && i.showInGallery && !/\.svg/i.test(i.title))
    .map((i) => {
      const src = i.srcset?.[i.srcset.length - 1]?.src || i.srcset?.[0]?.src;
      return src ? { url: ampliar(src), legenda: i.caption?.text || "" } : null;
    })
    .filter(Boolean)
    .slice(0, 8);

  return Response.json({
    titulo: dados.title,
    descricao: dados.description || "",
    resumo: dados.extract,
    imagem: ampliar(dados.thumbnail?.source, 800),
    fotos,
    link: dados.content_urls?.desktop?.page || "",
  });
  } catch (erro) {
    console.error("Erro ao carregar as informações do local:", erro);
    return Response.json(
      { erro: "Não foi possível carregar as informações deste local agora." },
      { status: 502 }
    );
  }
}
