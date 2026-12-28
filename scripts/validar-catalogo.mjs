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

export const TIPOS = ["avatar", "banner", "moldura-perfil", "moldura-conquista", "insignia"];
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
