"use strict";
const crypto = require("crypto");
const { query } = require("./db");

const VINCULOS = ["Família", "Professor(a)", "Gestão escolar", "Comunidade", "Outro"];
const LIMITE_POR_HORA = 5;
const INTERVALO_MINIMO_MS = 30 * 1000; // intervalo mínimo entre envios do mesmo visitante

// Por padrão o comentário é publicado NA HORA.
// Para voltar a exigir aprovação, crie no Vercel a variável APROVACAO_MANUAL=sim
const aprovacaoManual = () => /^(sim|true|1)$/i.test(process.env.APROVACAO_MANUAL || "");

// Bloqueia links (principal porta de entrada de spam)
const temLink = (t) => /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|br|io|ly|me|xyz|info|site|online)\b)/i.test(t);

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

function hashDoIp(req) {
    const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "").split(",")[0].trim();
    return crypto.createHash("sha256").update(ip + "|" + (process.env.ADMIN_TOKEN || "")).digest("hex").slice(0, 32);
}

// Limite de envios por visitante (guardado no banco, pois a função não tem memória)
async function excedeuLimite(req, tipo) {
    const ip = hashDoIp(req);
    const umaHora = new Date(Date.now() - 60 * 60 * 1000);
    await query("DELETE FROM envios WHERE criado_em < $1", [new Date(Date.now() - 24 * 60 * 60 * 1000)]);
    // Impede flood: o mesmo visitante precisa aguardar 30 segundos entre envios.
    const ultimo = await query(
        "SELECT criado_em FROM envios WHERE tipo=$1 AND ip_hash=$2 ORDER BY criado_em DESC LIMIT 1",
        [tipo, ip]
    );
    if (ultimo.rowCount && (Date.now() - new Date(ultimo.rows[0].criado_em).getTime()) < INTERVALO_MINIMO_MS) {
        return true;
    }

    // Limite adicional: no máximo 5 envios por hora por visitante.
    const r = await query(
        "SELECT COUNT(*)::int AS n FROM envios WHERE tipo=$1 AND ip_hash=$2 AND criado_em > $3",
        [tipo, ip, umaHora]
    );
    if (r.rows[0].n >= LIMITE_POR_HORA) return true;

    await query("INSERT INTO envios (tipo, ip_hash) VALUES ($1,$2)", [tipo, ip]);
    return false;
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

module.exports = { aprovacaoManual, temLink, VINCULOS, limpa, limpaTexto, corpo, responder, soMetodos, falhou, excedeuLimite, barraNaoAdmin };
