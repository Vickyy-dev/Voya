import fs from "node:fs";

const entrada = process.argv[2];
if (!entrada) {
  console.error("Uso: node scripts/gerar-estados.mjs caminho/do/arquivo.geojson");
  process.exit(1);
}

const geo = JSON.parse(fs.readFileSync(entrada, "utf8"));

// caixa que envolve o estado (usada como "tamanho" e centro de reserva)
function caixa(geometry) {
  let minLng = 180, maxLng = -180, minLat = 90, maxLat = -90;
  function percorrer(c) {
    if (typeof c[0] === "number") {
      if (c[0] < minLng) minLng = c[0];
      if (c[0] > maxLng) maxLng = c[0];
      if (c[1] < minLat) minLat = c[1];
      if (c[1] > maxLat) maxLat = c[1];
    } else {
      c.forEach(percorrer);
    }
  }
  percorrer(geometry.coordinates);
  return { minLng, maxLng, minLat, maxLat };
}

const lista = [];
for (const f of geo.features) {
  const p = f.properties || {};
  const nome = p.name_pt || p.name || p.NAME_PT || p.NAME;
  if (!nome || !f.geometry) continue;

  const cx = caixa(f.geometry);
  const lat = typeof p.latitude === "number" ? p.latitude : (cx.minLat + cx.maxLat) / 2;
  const lng = typeof p.longitude === "number" ? p.longitude : (cx.minLng + cx.maxLng) / 2;

  lista.push({
    nome,
    pais: p.admin || p.ADMIN,
    codigoPais: p.adm0_a3 || p.ADM0_A3,
    lat: +lat.toFixed(3),
    lng: +lng.toFixed(3),
    area: +((cx.maxLng - cx.minLng) * (cx.maxLat - cx.minLat)).toFixed(2),
  });
}

fs.mkdirSync("public/dados", { recursive: true });
fs.writeFileSync("public/dados/estados.json", JSON.stringify(lista));
console.log(`Pronto! ${lista.length} estados salvos em public/dados/estados.json`);
