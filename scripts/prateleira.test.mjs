import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { TIPOS, validarCatalogo } from "./validar-catalogo.mjs";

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

  it("molduras de perfil cobrem os niveis 1 a 8, duas por nivel (A/B)", () => {
    const niveis = catalogo.itens
      .filter((item) => item.tipo === "moldura-perfil" && item.ativo)
      .map((item) => item.nivel)
      .sort((a, b) => a - b);
    expect(niveis).toEqual([1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8]);
  });
});
