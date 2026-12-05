"use strict";
const { query } = require("../lib/db");
const U = require("../lib/util");

module.exports = async function (req, res) {
    if (U.soMetodos(req, res, ["POST"])) return;
    try {
        const b = U.corpo(req);
        if (b.site) return U.responder(res, 201, { ok: true });
        const nome = U.limpa(b.nome, 80);
        const email = U.limpa(b.email, 120);
        const mensagem = U.limpaTexto(b.mensagem, 2000);
        if (nome.length < 2) return U.responder(res, 400, { erro: "Informe seu nome." });
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return U.responder(res, 400, { erro: "E-mail inválido." });
        if (mensagem.length < 3) return U.responder(res, 400, { erro: "Escreva sua mensagem." });
        if (await U.excedeuLimite(req, "contato")) {
            return U.responder(res, 429, { erro: "Muitos envios seguidos. Tente novamente mais tarde." });
        }
        await query("INSERT INTO contatos (nome, email, mensagem) VALUES ($1,$2,$3)", [nome, email, mensagem]);
        U.responder(res, 201, { ok: true, mensagem: "Mensagem enviada! Em breve entraremos em contato." });
    } catch (e) { U.falhou(res, e); }
};
