import { useEffect, useRef } from "react";
import { ArrowUpRight, X } from "lucide-react";
import Markdown from "react-markdown";
import { links } from "./content";
import { date, size, type Release } from "./releases";
import { DownloadLink, Eyebrow } from "./ui";

// Card de atualizacao exibido sobre o site quando a rota e /atualizar.
// E o destino do link da notificacao de atualizacao do app.
export function AtualizarCard({
  release,
  loading,
  error,
  aoFechar,
}: {
  release?: Release;
  loading: boolean;
  error: string;
  aoFechar: () => void;
}) {
  const fechar = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    fechar.current?.focus();
    const aoTeclar = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") aoFechar();
    };
    document.addEventListener("keydown", aoTeclar);
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", aoTeclar);
      document.body.style.overflow = overflowAnterior;
    };
  }, [aoFechar]);

  return (
    <div
      className="atualizar-fundo"
      role="presentation"
      onClick={(evento) => {
        if (evento.target === evento.currentTarget) aoFechar();
      }}
    >
      <section
        className="atualizar-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="atualizar-titulo"
      >
        <button
          ref={fechar}
          className="atualizar-fechar"
          aria-label="Fechar e ver o site"
          onClick={aoFechar}
        >
          <X size={20} />
        </button>
        <Eyebrow>ATUALIZAÇÃO DO NOPONTO</Eyebrow>
        <h2 id="atualizar-titulo">Uma versão nova chegou.</h2>
        <p>
          Baixe a versão mais recente do aplicativo para Android e instale por
          cima da atual: seus dados e configurações ficam como estão.
        </p>
        {loading ? (
          <p role="status">Consultando a versão mais recente…</p>
        ) : release ? (
          <>
            <div className="release-meta">
              <span className="beta">
                {release.beta ? "BETA" : "VERSÃO PÚBLICA"}
              </span>
              <strong>{release.name}</strong>
              <span>
                {date(release.published)} · {size(release.apk.size)}
              </span>
            </div>
            {release.body.trim() && (
              <div className="atualizar-notas">
                <h3>O que há de novo</h3>
                <div className="markdown">
                  <Markdown skipHtml>{release.body}</Markdown>
                </div>
              </div>
            )}
            <DownloadLink release={release} className="button atualizar-baixar" />
            <a className="text-link" href={release.url}>
              Notas completas no GitHub <ArrowUpRight size={16} />
            </a>
          </>
        ) : (
          <div className="api-error" role="status">
            <strong>Vamos encontrar seu download.</strong>
            <p>
              {error || "Nenhum APK válido foi encontrado no momento."} Acesse
              as publicações oficiais para baixar a versão mais recente.
            </p>
            <a className="button" href={links.releases}>
              Ver versões no GitHub <ArrowUpRight size={18} />
            </a>
          </div>
        )}
        <p className="small">
          Instalação por APK, fora da Play Store. Se o Android solicitar,
          permita a instalação por este navegador apenas para concluir e
          depois revogue a permissão.
        </p>
      </section>
    </div>
  );
}

// A rota /atualizar e uma pagina propria do build; o card aparece sobre o
// site normal e fechar volta para a raiz, sem recarregar.
export function ehRotaAtualizar(pathname = window.location.pathname) {
  return /\/atualizar\/?$/.test(pathname);
}
