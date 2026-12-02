"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Globe from "react-globe.gl";
import * as THREE from "three";

// ---------- continentes e oceanos (posições fixas) ----------
const CONTINENTES = [
  { nome: "América do Norte", lat: 45, lng: -100 },
  { nome: "América do Sul", lat: -15, lng: -58 },
  { nome: "Europa", lat: 52, lng: 15 },
  { nome: "África", lat: 5, lng: 20 },
  { nome: "Ásia", lat: 45, lng: 90 },
  { nome: "Oceania", lat: -25, lng: 135 },
  { nome: "Antártida", lat: -80, lng: 0 },
];

const OCEANOS = [
  { nome: "Oceano Pacífico", lat: 28, lng: -150 },
  { nome: "Oceano Pacífico", lat: -22, lng: -130 },
  { nome: "Oceano Atlântico", lat: 30, lng: -42 },
  { nome: "Oceano Atlântico", lat: -22, lng: -15 },
  { nome: "Oceano Índico", lat: -20, lng: 80 },
  { nome: "Oceano Glacial Ártico", lat: 85, lng: 60 },
  { nome: "Oceano Antártico", lat: -62, lng: 60 },
];

// ---------- funções auxiliares ----------
function nomeDoPais(p) {
  return p.NAME_PT || p.NAME || p.ADMIN || "Sem nome";
}

// onde colocar o nome do país no mapa
function pontoDoRotulo(f) {
  const p = f.properties || {};
  if (typeof p.LABEL_X === "number" && typeof p.LABEL_Y === "number") {
    return { lat: p.LABEL_Y, lng: p.LABEL_X };
  }
  const g = f.geometry;
  const poligonos = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
  const maior = poligonos.reduce((a, b) => (b[0].length > a[0].length ? b : a));
  const anel = maior[0];
  const lng = anel.reduce((s, c) => s + c[0], 0) / anel.length;
  const lat = anel.reduce((s, c) => s + c[1], 0) / anel.length;
  return { lat, lng };
}

// altitude = quão longe a câmera está (maior = mais longe)
function nivelDaAltitude(altitude) {
  if (altitude > 1.3) return "mundo"; // continentes e oceanos
  if (altitude > 0.45) return "paises"; // países
  return "estados"; // (por enquanto ainda mostra países)
}

export default function Globo({
  onSelecionar = (local) => console.log("Selecionado:", local),
  destino,
}) {
  const globeRef = useRef();
  const nuvensRef = useRef(null);
  const [tamanho, setTamanho] = useState(600);
  const [nivel, setNivel] = useState("mundo");
  const [paises, setPaises] = useState([]);
  const [hover, setHover] = useState(null);
  const [fonte, setFonte] = useState(null);
  const [zoomAproximado, setZoomAproximado] = useState(false);

  // tamanho responsivo
  useEffect(() => {
    function ajustar() {
      setTamanho(Math.min(window.innerWidth * 0.9, window.innerHeight * 0.8, 850));
    }
    ajustar();
    window.addEventListener("resize", ajustar);
    return () => window.removeEventListener("resize", ajustar);
  }, []);

  // carrega os países
  useEffect(() => {
    fetch("/dados/paises.geojson")
      .then((r) => r.json())
      .then((geo) => setPaises(geo.features))
      .catch((e) => console.error("Erro ao carregar países:", e));
  }, []);

  // carrega a fonte com acentos
  useEffect(() => {
    fetch("/fontes/fonte.typeface.json")
      .then((r) => r.json())
      .then(setFonte)
      .catch((e) => console.error("Erro ao carregar fonte:", e));
  }, []);

  // rotação, relevo, oceanos e nuvens
  useEffect(() => {
    const globe = globeRef.current;
    if (!globe) return;
    let cancelado = false;
    let animacao;
    let nuvens;

    const controls = globe.controls();
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.5;
    controls.enableZoom = true;
    controls.minDistance = 115;
    controls.maxDistance = 500;
    controls.zoomSpeed = 0.6;

    let material = null;
    globe.scene().traverse((obj) => {
      if (!material && obj.isMesh && obj.material?.isMeshPhongMaterial) {
        material = obj.material;
      }
    });

    if (material) {
      material.bumpScale = 5;
      new THREE.TextureLoader().load("/globo/agua.png", (textura) => {
        if (cancelado) return;
        material.specularMap = textura;
        material.specular = new THREE.Color("#8899aa");
        material.shininess = 18;
        material.needsUpdate = true;
      });
    }

    new THREE.TextureLoader().load("/globo/nuvens.png", (textura) => {
      if (cancelado) return;
      textura.colorSpace = THREE.SRGBColorSpace;
      nuvens = new THREE.Mesh(
        new THREE.SphereGeometry(globe.getGlobeRadius() * 1.005, 75, 75),
        new THREE.MeshPhongMaterial({ map: textura, transparent: true, opacity: 0.55 })
      );
      nuvensRef.current = nuvens;
      globe.scene().add(nuvens);

      const girar = () => {
        nuvens.rotation.y += 0.00012;
        animacao = requestAnimationFrame(girar);
      };
      girar();
    });

    return () => {
      cancelado = true;
      cancelAnimationFrame(animacao);
      if (nuvens) globe.scene().remove(nuvens);
      nuvensRef.current = null;
    };
  }, []);

  // ---------- nomes que aparecem em cada nível de zoom ----------
  const rotulos = useMemo(() => {
    if (nivel === "mundo") {
      return [
        ...CONTINENTES.map((c) => ({ ...c, tipo: "continente", tamanho: 2.6, cor: "#ffffff" })),
        ...OCEANOS.map((o) => ({ ...o, tipo: "oceano", tamanho: 2.0, cor: "#7dd3fc" })),
      ];
    }
    const lista = paises.map((f) => {
      const p = f.properties || {};
      const ponto = pontoDoRotulo(f);
      const rank = p.LABELRANK ?? 5; // menor = país mais importante
      return {
        nome: nomeDoPais(p),
        lat: ponto.lat,
        lng: ponto.lng,
        tipo: "pais",
        rank,
        tamanho: rank <= 3 ? 1.0 : rank <= 5 ? 0.75 : 0.55,
        cor: "#fef3c7",
        feature: f,
      };
    });
    return nivel === "paises" ? lista.filter((l) => l.rank <= 5) : lista;
  }, [nivel, paises]);

  // ---------- interações ----------
  function atualizarNivel(altitude) {
    setNivel(nivelDaAltitude(altitude));
    setZoomAproximado(altitude <= 1.3);
    if (nuvensRef.current) nuvensRef.current.visible = altitude > 0.5; // some com as nuvens de perto
  }

  function voarPara(lat, lng, altitude) {
    const globe = globeRef.current;
    if (!globe) return;
    globe.controls().autoRotate = false;
    globe.pointOfView({ lat, lng, altitude }, 1500);
    atualizarNivel(altitude);
  }

  function aoClicarPais(f) {
    if (!f) return;
    const p = f.properties || {};
    const ponto = pontoDoRotulo(f);
    voarPara(ponto.lat, ponto.lng, 0.9);
    onSelecionar({
      tipo: "pais",
      nome: nomeDoPais(p),
      nomeIngles: p.NAME || p.ADMIN,
      continente: p.CONTINENT,
      lat: ponto.lat,
      lng: ponto.lng,
    });
  }

  function aoClicarRotulo(l) {
    if (l.tipo === "continente") {
      voarPara(l.lat, l.lng, 1.6);
      onSelecionar({ tipo: "continente", nome: l.nome });
    } else if (l.tipo === "pais") {
      aoClicarPais(l.feature);
    }
  }

  useEffect(() => {
    if (
      destino?.origem !== "busca" ||
      !Number.isFinite(destino.lat) ||
      !Number.isFinite(destino.lng)
    ) {
      return;
    }

    const altitude =
      destino.tipo === "pais" ? 0.9 : destino.tipo === "estado" ? 0.4 : 0.3;
    voarPara(destino.lat, destino.lng, altitude);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [destino]);

  return (
    <div
      className="relative"
      style={{
        width: tamanho,
        height: tamanho,
        ...(zoomAproximado
          ? {
              maskImage: "radial-gradient(ellipse at center, black 60%, transparent 100%)",
              WebkitMaskImage:
                "radial-gradient(ellipse at center, black 60%, transparent 100%)",
            }
          : {}),
      }}
    >
      <Globe
        ref={globeRef}
        globeImageUrl="/globo/terra.jpg"
        bumpImageUrl="/globo/topologia.png"
        globeTileEngineUrl={(x, y, l) =>
          `https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2020_3857/default/g/${l}/${y}/${x}.jpg`
        }
        globeTileEngineMaxLevel={12}
        backgroundColor="rgba(0,0,0,0)"
        atmosphereColor="#7ab8ff"
        atmosphereAltitude={0.15}
        width={tamanho}
        height={tamanho}
        onZoom={(pov) => atualizarNivel(pov.altitude)}
        polygonsData={paises}
        polygonCapColor={(d) => (d === hover ? "rgba(125,211,252,0.35)" : "rgba(0,0,0,0.01)")}
        polygonSideColor={() => "rgba(0,0,0,0)"}
        polygonStrokeColor={() => "rgba(255,255,255,0.35)"}
        polygonAltitude={(d) => (d === hover ? 0.01 : 0.008)}
        polygonsTransitionDuration={150}
        onPolygonHover={setHover}
        onPolygonClick={aoClicarPais}
        labelsData={rotulos}
        labelLat="lat"
        labelLng="lng"
        labelText="nome"
        labelSize="tamanho"
        labelColor={(d) => d.cor}
        labelAltitude={0.012}
        labelIncludeDot={false}
        labelResolution={3}
        {...(fonte ? { labelTypeFace: fonte } : {})}
        onLabelClick={aoClicarRotulo}
      />
    </div>
  );
}