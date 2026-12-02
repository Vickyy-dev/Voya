"use client";

export default function Aviao({
  largura = 130,
  tamanhoGlobo = 600,
  efeito = "",
  rodada = 0,
  onClick,
  onFimDoEfeito,
}) {
  const fumacas = [
    { atraso: 0, desvio: -4 },
    { atraso: 0.4, desvio: 6 },
    { atraso: 0.8, desvio: -8 },
    { atraso: 1.2, desvio: 3 },
    { atraso: 1.6, desvio: -2 },
    { atraso: 2.0, desvio: 8 },
    { atraso: 2.4, desvio: -6 },
    { atraso: 2.8, desvio: 4 },
  ];
  const ventos = [
    { top: 36, atraso: 0.2, comprimento: 70 },
    { top: 60, atraso: 0.9, comprimento: 90 },
    { top: 76, atraso: 1.5, comprimento: 60 },
  ];

  return (
    <div
      className="av-caixa"
      data-efeito={efeito}
      style={{ "--globo-tamanho": `${tamanhoGlobo}px` }}
    >
      <style>{`
        .av-caixa {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          z-index: 5;
          pointer-events: none;
        }
        .av-aviao {
          position: absolute;
          left: 50%;
          top: 50%;
          display: grid;
          place-items: center;
          padding: 0;
          border: 0;
          background: transparent;
          cursor: pointer;
          pointer-events: auto;
          filter: drop-shadow(0 6px 10px rgba(45, 212, 191, 0.35));
          transform: translate(-50%, -50%) translateY(calc(var(--globo-tamanho) * -0.42));
        }
        .av-aviao:focus-visible {
          outline: 2px solid #7dd3fc;
          outline-offset: 6px;
          border-radius: 999px;
        }
        .av-aviao-svg {
          position: relative;
          z-index: 1;
          pointer-events: none;
        }
        .av-caixa[data-efeito="dash"] .av-aviao {
          animation: av-dash 700ms cubic-bezier(0.2, 0.8, 0.3, 1) both;
        }
        .av-caixa[data-efeito="dash"] .av-vento {
          animation-duration: 250ms;
        }
        @keyframes av-dash {
          0%, 45%, 100% {
            transform: translate(-50%, -50%) translateY(calc(var(--globo-tamanho) * -0.42));
          }
        }
        .av-caixa[data-efeito="queda"] .av-aviao {
          animation: av-queda 1.2s ease-in-out both;
        }
        @keyframes av-queda {
          0%, 100% {
            transform: translate(-50%, -50%) translateY(calc(var(--globo-tamanho) * -0.42));
          }
          20% {
            transform: translate(-50%, -50%) translateY(calc(var(--globo-tamanho) * -0.42 - 18px)) rotate(-12deg);
          }
          62% {
            transform: translate(-50%, -50%) translateY(calc(var(--globo-tamanho) * -0.42 + 75px)) translateX(18px) rotate(32deg) scale(0.82);
          }
        }
        .av-fumaca-preta {
          position: absolute;
          z-index: 2;
          left: 4px;
          top: 50%;
          width: 26px;
          height: 26px;
          border-radius: 50%;
          background: radial-gradient(circle, rgb(8 10 18 / 95%) 15%, rgb(20 24 35 / 75%) 55%, transparent 75%);
          opacity: 0;
          pointer-events: none;
        }
        .av-caixa[data-efeito="queda"] .av-fumaca-preta {
          animation: av-fumaca-preta 1.2s ease-out both;
        }
        @keyframes av-fumaca-preta {
          0%, 100% { opacity: 0; transform: translate(-10px, -50%) scale(0.4); }
          25% { opacity: 0.95; }
          70% { opacity: 0.8; transform: translate(-55px, -85%) scale(2.4); }
        }
        .av-caixa[data-efeito="queda"] .av-fumaca {
          animation-duration: 800ms;
          filter: brightness(0.12);
        }
        .av-fumaca {
          position: absolute;
          left: 0;
          top: 50%;
          width: 16px;
          height: 16px;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(255,255,255,0.75), rgba(255,255,255,0));
          opacity: 0;
          animation: av-fumaca 2.1s ease-out infinite;
        }
        @keyframes av-fumaca {
          0% { transform: translate(0, 0) scale(0.4); opacity: 0.8; }
          100% { transform: translate(-170px, var(--desvio)) scale(2.4); opacity: 0; }
        }
        .av-vento {
          position: absolute;
          left: -20px;
          height: 2px;
          border-radius: 2px;
          background: linear-gradient(to left, rgba(255,255,255,0.7), rgba(255,255,255,0));
          opacity: 0;
          animation: av-vento 1.4s linear infinite;
        }
        @keyframes av-vento {
          0% { transform: translateX(0); opacity: 0; }
          20% { opacity: 0.8; }
          100% { transform: translateX(-200px); opacity: 0; }
        }
        @media (prefers-reduced-motion: reduce) {
          .av-caixa[data-efeito="dash"] .av-aviao { animation-duration: 900ms; }
          .av-caixa[data-efeito="queda"] .av-aviao,
          .av-caixa[data-efeito="queda"] .av-fumaca-preta { animation-duration: 1.5s; }
          .av-fumaca { animation-duration: 3.5s; }
          .av-vento { animation-duration: 2.5s; }
        }
      `}</style>

      <button
        type="button"
        className="av-aviao"
        key={rodada}
        style={{ width: largura, height: largura / 2 }}
        onClick={onClick}
        onAnimationEnd={(event) => {
          if (event.target === event.currentTarget) onFimDoEfeito?.();
        }}
        aria-label="Clique para dar um impulso no avião. Cinco cliques rápidos fazem uma queda engraçada."
        title="Clique para dar um dash; cinco cliques rápidos fazem o avião soltar fumaça preta"
      >
        {ventos.map((v, i) => (
          <span
            key={`v${i}`}
            className="av-vento"
            style={{ top: v.top, width: v.comprimento, animationDelay: `${v.atraso}s` }}
          />
        ))}

        {fumacas.map((f, i) => (
          <span
            key={`f${i}`}
            className="av-fumaca"
            style={{ animationDelay: `${f.atraso}s`, "--desvio": `${f.desvio}px` }}
          />
        ))}

        <span className="av-fumaca-preta" />

        <svg className="av-aviao-svg" viewBox="0 0 120 60" width={largura} height={largura / 2}>
          <defs>
            <linearGradient id="av-corpo" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset="1" stopColor="#cbd5e1" />
            </linearGradient>
          </defs>
          <path d="M14 27 L6 6 L24 6 L36 25 Z" fill="#2dd4bf" />
          <path d="M52 33 L34 54 L56 54 L80 34 Z" fill="#14b8a6" />
          <ellipse cx="60" cy="44" rx="9" ry="3.6" fill="#94a3b8" />
          <path
            d="M8 30 Q8 24 22 24 L88 24 Q112 26 117 30 Q112 34 88 36 L22 36 Q8 36 8 30 Z"
            fill="url(#av-corpo)"
          />
          <rect x="20" y="29" width="70" height="2.5" fill="#fb923c" opacity="0.9" />
          <circle cx="42" cy="28" r="1.8" fill="#38bdf8" />
          <circle cx="52" cy="28" r="1.8" fill="#38bdf8" />
          <circle cx="62" cy="28" r="1.8" fill="#38bdf8" />
          <circle cx="72" cy="28" r="1.8" fill="#38bdf8" />
          <path d="M96 26.5 Q106 27 111 30 L96 30 Z" fill="#38bdf8" />
        </svg>
      </button>
    </div>
  );
}
