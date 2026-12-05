"use strict";
const crypto = require("crypto");

const VINCULOS = ["Família", "Professor(a)", "Gestão escolar", "Comunidade", "Outro"];

// Por padrão o comentário é publicado NA HORA.
// Para voltar a exigir aprovação, crie no Vercel a variável APROVACAO_MANUAL=sim
const aprovacaoManual = () => /^(sim|true|1)$/i.test(process.env.APROVACAO_MANUAL || "");

const limpa = (v, max) => String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, max);
const limpaTexto = (v, max) => String(v == null ? "" : v).replace(/\r/g, "").trim().slice(0, max);

function corpo(req) {
    if (req.body && typeof req.body === "object") return req.body;
    if (typeof req.body === "string") {
        try { return JSON.parse(req.body); } catch (e) { return {}; }
    }
    return {};
}

function responder(res, status, dados) {
    res.setHeader("Cache-Control", "no-store");
    res.status(status).json(dados);
}

// Retorna true se a requisição foi barrada (método errado)
function soMetodos(req, res, metodos) {
    if (metodos.includes(req.method)) return false;
    res.setHeader("Allow", metodos.join(", "));
    responder(res, 405, { erro: "Método não permitido." });
    return true;
}

function falhou(res, e) {
    console.error(e);
    const semBanco = e && /DATABASE_URL/.test(e.message || "");
    responder(res, 500, { erro: semBanco ? "Banco de dados não configurado." : "Erro interno." });
}

// Retorna true se NÃO autorizado (e já respondeu)
function barraNaoAdmin(req, res) {
    const esperado = process.env.ADMIN_TOKEN || "";
    if (esperado.length < 12) {
        responder(res, 500, { erro: "ADMIN_TOKEN não configurado (mínimo 12 caracteres)." });
        return true;
    }
    const a = Buffer.from(String(req.headers["x-admin-token"] || ""));
    const b = Buffer.from(esperado);
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) return false;
    responder(res, 401, { erro: "Não autorizado." });
    return true;
}

module.exports = { aprovacaoManual, VINCULOS, limpa, limpaTexto, corpo, responder, soMetodos, falhou, barraNaoAdmin };
