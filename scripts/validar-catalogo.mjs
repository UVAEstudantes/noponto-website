// Valida a prateleira de imagens do app (public/app/catalogo.json).
//
// Uso: npm run validar:catalogo
// O teste src/prateleira.test.ts roda a mesma validacao no CI do Pages,
// entao catalogo quebrado nao publica.
//
// Regras que o app espera:
// - codigo unico, estavel (chave do cache; nao renomear; camelCase ok);
// - link relativo em assets/<tipo>/ ou data URI WebP (catalogo v2);
// - versao inteira >= 1: trocou o arquivo, suba a versao, senao o app
//   continua com a copia em cache e o Pages pode servir a antiga;
// - ativo=false tira o item da prateleira sem apagar o arquivo;
// - SVG sem script e sem referencia externa; PNG/WebP pela assinatura.
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const TIPOS = ["avatar", "banner", "moldura-perfil", "moldura-conquista", "insignia", "fundo-card"];

// Padrao geometrico do catalogo v6 (ver public/app/README.md):
// canvas quadrado 768x768, centro 384,384, circunferencia do meio
// com 450px de diametro (abertura das duas molduras e disco do
// avatar/insignia), banner com disco de 708px e fundo do card de
// compartilhar perfil opaco de 1620x1080 (3:2).
export const GEOMETRIA = {
  canvasQuadrado: [768, 768],
  centro: [384, 384],
  diametroMeio: 450,
  raioMeio: 225,
  diametroBanner: 708,
  canvasFundoCard: [1620, 1080],
};
const DIMENSOES = {
  avatar: GEOMETRIA.canvasQuadrado,
  banner: GEOMETRIA.canvasQuadrado,
  "moldura-perfil": GEOMETRIA.canvasQuadrado,
  "moldura-conquista": GEOMETRIA.canvasQuadrado,
  insignia: GEOMETRIA.canvasQuadrado,
  "fundo-card": GEOMETRIA.canvasFundoCard,
};

// Le largura/altura do cabecalho WebP (VP8, VP8L ou VP8X) sem
// dependencia, para conferir que o arquivo bate com o catalogo.
export function dimensoesWebp(conteudo) {
  if (conteudo.length < 30) return null;
  const tipo = conteudo.subarray(12, 16).toString("ascii");
  if (tipo === "VP8X") {
    return [
      conteudo.readUIntLE(24, 3) + 1,
      conteudo.readUIntLE(27, 3) + 1,
    ];
  }
  if (tipo === "VP8L") {
    const bits = conteudo.readUInt32LE(21);
    return [(bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1];
  }
  if (tipo === "VP8 ") {
    return [
      conteudo.readUInt16LE(26) & 0x3fff,
      conteudo.readUInt16LE(28) & 0x3fff,
    ];
  }
  return null;
}
const FORMATOS = { svg: ".svg", png: ".png", webp: ".webp" };

export function validarCatalogo(catalogo, lerArquivo) {
  const erros = [];
  if (!catalogo || typeof catalogo !== "object" || Array.isArray(catalogo)) {
    return ["catalogo nao e um objeto JSON"];
  }
  if (!Number.isInteger(catalogo.versaoCatalogo) || catalogo.versaoCatalogo < 1) {
    erros.push("versaoCatalogo precisa ser inteiro >= 1");
  }
  if (!Array.isArray(catalogo.itens) || catalogo.itens.length === 0) {
    erros.push("itens precisa ser uma lista nao vazia");
    return erros;
  }
  const codigos = new Set();
  for (const item of catalogo.itens) {
    const rotulo = item && typeof item.codigo === "string" ? item.codigo : "(sem codigo)";
    const falha = (msg) => erros.push(`${rotulo}: ${msg}`);
    if (!item || typeof item !== "object") { falha("item nao e objeto"); continue; }
    if (!/^[a-z][a-zA-Z0-9]*(-[a-zA-Z0-9]+)*$/.test(item.codigo ?? "")) falha("codigo fora do padrao letras-e-hifen");
    if (codigos.has(item.codigo)) falha("codigo duplicado");
    codigos.add(item.codigo);
    if (typeof item.nome !== "string" || !item.nome.trim()) falha("nome vazio");
    if (!TIPOS.includes(item.tipo)) falha(`tipo invalido: ${item.tipo}`);
    if (!Number.isInteger(item.nivel) || item.nivel < 0) falha("nivel precisa ser inteiro >= 0");
    if (typeof item.colecao !== "string" || !item.colecao.trim()) falha("colecao vazia");
    if (!Number.isInteger(item.versao) || item.versao < 1) falha("versao precisa ser inteiro >= 1");
    if (typeof item.ativo !== "boolean") falha("ativo precisa ser true/false");
    if (!(item.formato in FORMATOS)) falha(`formato invalido: ${item.formato}`);
    const esperado = `assets/${item.tipo}/`;     const ehDataUriWebp =       typeof item.link === "string" && item.link.startsWith("data:image/webp;base64,");
    if (typeof item.link !== "string" || (!item.link.startsWith(esperado) && !ehDataUriWebp)) {
      falha(`link precisa comecar com ${esperado} ou ser data URI WebP`);
      continue;
    }
    if (!ehDataUriWebp && (item.link.includes("..") || item.link.includes("://"))) falha("link precisa ser relativo, sem ..");
    if (ehDataUriWebp ? item.formato !== "webp" : !item.link.endsWith(FORMATOS[item.formato] ?? "")) falha("extensao do link nao bate com o formato");
    const conteudo = ehDataUriWebp ? Buffer.from(item.link.slice(23), "base64") : lerArquivo(item.link);
    if (conteudo === null) { falha(`arquivo nao existe: ${item.link}`); continue; }
    if (conteudo.length === 0) falha("arquivo vazio");
    if (conteudo.length > 2 * 1024 * 1024) falha("arquivo acima de 2 MB; otimize antes de subir");
    if (item.formato === "svg") {
      const texto = conteudo.toString("utf8");
      if (!texto.includes("<svg")) falha("svg sem elemento <svg>");
      if (/<script/i.test(texto)) falha("svg com <script> nao entra");
      if (/(?:href|src)\s*=\s*["']https?:/i.test(texto)) falha("svg com referencia externa nao entra");
      if (/data:image/i.test(texto)) falha("svg com imagem embutida nao entra; use png/webp direto");
    }
    if (item.formato === "png" && conteudo.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") {
      falha("arquivo .png sem assinatura PNG");
    }
    if (item.formato === "webp" &&
        !(conteudo.subarray(0, 4).toString("ascii") === "RIFF" &&
          conteudo.subarray(8, 12).toString("ascii") === "WEBP")) {
      falha("arquivo .webp sem assinatura WebP");
    }
    // Geometria fixa por tipo: tamanho declarado, tamanho real do
    // arquivo e fundo (transparente; so o fundo-card e opaco).
    const dimensaoEsperada = DIMENSOES[item.tipo];
    if (dimensaoEsperada &&
        (item.largura !== dimensaoEsperada[0] || item.altura !== dimensaoEsperada[1])) {
      falha(`dimensao precisa ser ${dimensaoEsperada[0]}x${dimensaoEsperada[1]} para ${item.tipo}`);
    }
    if (item.formato === "webp") {
      const real = dimensoesWebp(conteudo);
      if (!real) falha("cabecalho WebP ilegivel");
      else if (real[0] !== item.largura || real[1] !== item.altura) {
        falha(`arquivo WebP e ${real[0]}x${real[1]}, catalogo diz ${item.largura}x${item.altura}`);
      }
    }
    const fundoEsperado = item.tipo === "fundo-card" ? "opaco" : "transparente";
    if (item.fundo !== fundoEsperado) falha(`fundo precisa ser ${fundoEsperado} para ${item.tipo}`);
    const geo = item.geometria;
    if (!geo || typeof geo !== "object") {
      falha("geometria ausente");
    } else if (item.tipo === "fundo-card") {
      if (JSON.stringify(geo.canvas) !== JSON.stringify(GEOMETRIA.canvasFundoCard)) {
        falha("geometria.canvas do fundo-card precisa ser [1620,1080]");
      }
    } else {
      if (JSON.stringify(geo.canvas) !== JSON.stringify(GEOMETRIA.canvasQuadrado)) {
        falha("geometria.canvas precisa ser [768,768]");
      }
      if (JSON.stringify(geo.centro) !== JSON.stringify(GEOMETRIA.centro)) {
        falha("geometria.centro precisa ser [384,384]");
      }
      const diametro = item.tipo === "banner" ? geo.diametroDisco
        : item.tipo.startsWith("moldura") ? geo.diametroAbertura
        : geo.diametroDisco;
      const diametroEsperado = item.tipo === "banner"
        ? GEOMETRIA.diametroBanner : GEOMETRIA.diametroMeio;
      if (diametro !== diametroEsperado) {
        falha(`diametro do meio precisa ser ${diametroEsperado} para ${item.tipo}`);
      }
    }
  }
  return erros;
}

const executadoDireto = process.argv[1] === fileURLToPath(import.meta.url);
if (executadoDireto) {
  const raiz = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "app");
  const catalogo = JSON.parse(readFileSync(join(raiz, "catalogo.json"), "utf8"));
  const erros = validarCatalogo(catalogo, (link) => {
    const caminho = join(raiz, link);
    return existsSync(caminho) ? readFileSync(caminho) : null;
  });
  if (erros.length) {
    console.error("Catalogo invalido:\n- " + erros.join("\n- "));
    process.exit(1);
  }
  const ativos = catalogo.itens.filter((i) => i.ativo).length;
  console.log(`Catalogo ok: ${catalogo.itens.length} itens (${ativos} ativos), versaoCatalogo ${catalogo.versaoCatalogo}.`);
}
