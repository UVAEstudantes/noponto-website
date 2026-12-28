import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { GEOMETRIA, TIPOS, validarCatalogo } from "./validar-catalogo.mjs";

// A prateleira do app vive em public/app e e servida pelo Pages como
// /noponto-website/app/. Este teste roda no workflow de publicacao:
// catalogo quebrado (link errado, codigo duplicado, svg com script)
// nao chega ao app. Fica em scripts/ porque o tsc do site nao tem
// tipos de Node e so inclui src/.
const raiz = join(process.cwd(), "public", "app");
const catalogo = JSON.parse(readFileSync(join(raiz, "catalogo.json"), "utf8"));

describe("prateleira de imagens do app", () => {
  it("catalogo valido, com imagem valida para cada item", () => {
    const erros = validarCatalogo(catalogo, (link) => {
      const caminho = join(raiz, link);
      return existsSync(caminho) ? readFileSync(caminho) : null;
    });
    expect(erros).toEqual([]);
  });

  it("tem item ativo de cada tipo da prateleira", () => {
    for (const tipo of TIPOS) {
      const ativos = catalogo.itens.filter((item) => item.tipo === tipo && item.ativo);
      expect(ativos.length, tipo).toBeGreaterThan(0);
    }
  });

  it("fundos do card de compartilhar perfil: os seis estilos, 1620x1080 opacos", () => {
    const fundos = catalogo.itens.filter((item) => item.tipo === "fundo-card" && item.ativo);
    expect(fundos.map((item) => item.codigo).sort()).toEqual([
      "fundo-card-classico",
      "fundo-card-mapa-escuro",
      "fundo-card-medalha",
      "fundo-card-onibus-noite",
      "fundo-card-rio-claro",
      "fundo-card-rota-rio",
    ]);
    for (const fundo of fundos) {
      expect([fundo.largura, fundo.altura]).toEqual(GEOMETRIA.canvasFundoCard);
      expect(fundo.fundo).toBe("opaco");
    }
  });

  it("geometria fixa: abertura das molduras e disco do avatar/insignia com 450px", () => {
    for (const item of catalogo.itens.filter((i) => i.ativo && i.tipo !== "fundo-card")) {
      expect([item.largura, item.altura], item.codigo).toEqual(GEOMETRIA.canvasQuadrado);
      expect(item.geometria.centro, item.codigo).toEqual(GEOMETRIA.centro);
      const diametro = item.tipo.startsWith("moldura")
        ? item.geometria.diametroAbertura
        : item.geometria.diametroDisco;
      const esperado = item.tipo === "banner"
        ? GEOMETRIA.diametroBanner
        : GEOMETRIA.diametroMeio;
      expect(diametro, item.codigo).toBe(esperado);
    }
  });

  it("molduras de perfil cobrem os niveis 1 a 8, duas por nivel (A/B)", () => {
    const niveis = catalogo.itens
      .filter((item) => item.tipo === "moldura-perfil" && item.ativo)
      .map((item) => item.nivel)
      .sort((a, b) => a - b);
    expect(niveis).toEqual([1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8]);
  });
});
