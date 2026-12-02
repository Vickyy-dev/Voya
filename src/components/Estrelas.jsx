"use client";
import { useEffect, useState } from "react";

export default function Estrelas({ quantidade = 200 }) {
  const [estrelas, setEstrelas] = useState([]);

  useEffect(() => {
    setEstrelas(
      Array.from({ length: quantidade }, (_, i) => ({
        id: i,
        top: Math.random() * 100,
        left: Math.random() * 100,
        tamanho: Math.random() * 2.5 + 1.5,
        atraso: Math.random() * 5,
        duracao: Math.random() * 3 + 2,
      }))
    );
  }, [quantidade]);

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        overflow: "hidden",
        pointerEvents: "none",
        zIndex: 0,
      }}
    >
      <style>{`
        @keyframes brilhar {
          0%, 100% { opacity: 0.2; transform: scale(1); }
          50% { opacity: 1; transform: scale(1.6); }
        }
      `}</style>

      {estrelas.map((e) => (
        <span
          key={e.id}
          style={{
            position: "absolute",
            top: `${e.top}%`,
            left: `${e.left}%`,
            width: `${e.tamanho}px`,
            height: `${e.tamanho}px`,
            borderRadius: "50%",
            background: "white",
            boxShadow: "0 0 6px 1px rgba(255,255,255,0.8)",
            animation: `brilhar ${e.duracao}s ease-in-out ${e.atraso}s infinite`,
          }}
        />
      ))}
    </div>
  );
}