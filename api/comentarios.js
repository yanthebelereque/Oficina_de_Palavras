"use strict";
const { query } = require("../lib/db");
const U = require("../lib/util");

module.exports = async function (req, res) {
    if (U.soMetodos(req, res, ["GET", "POST"])) return;
    try {
        if (req.method === "GET") {
            // só comentários APROVADOS são públicos
            const r = await query(
                "SELECT id, nome, vinculo, mensagem, criado_em FROM comentarios WHERE status='aprovado' ORDER BY id DESC"
            );
            return U.responder(res, 200, r.rows);
        }

        const b = U.corpo(req);
        if (b.site) return U.responder(res, 201, { ok: true });      // campo-isca preenchido = robô
        const nome = U.limpa(b.nome, 60);
        const mensagemOriginal = String(b.mensagem == null ? "" : b.mensagem).replace(/\r/g, "").trim();
        if (mensagemOriginal.length > 200) return U.responder(res, 400, { erro: "O comentário deve ter no máximo 200 caracteres." });
        const mensagem = U.limpaTexto(mensagemOriginal, 200);
        const vinculo = U.VINCULOS.includes(b.vinculo) ? b.vinculo : "Outro";
        if (nome.length < 2) return U.responder(res, 400, { erro: "Informe seu nome." });
        if (mensagem.length < 3) return U.responder(res, 400, { erro: "Escreva seu comentário." });
        const manual = U.aprovacaoManual();
        if (!manual && (U.temLink(mensagem) || U.temLink(nome))) {
            return U.responder(res, 400, { erro: "Por segurança, não são aceitos links nos comentários." });
        }
        // evita duplicar o mesmo comentário (duplo clique, reenvio)
        const dup = await query(
            "SELECT 1 FROM comentarios WHERE nome=$1 AND mensagem=$2 AND criado_em > $3 LIMIT 1",
            [nome, mensagem, new Date(Date.now() - 10 * 60 * 1000)]
        );
        if (dup.rowCount) return U.responder(res, 201, { ok: true, mensagem: "Seu comentário já foi enviado." });
        if (await U.excedeuLimite(req, "comentario")) {
            return U.responder(res, 429, { erro: "Muitos envios seguidos. Tente novamente mais tarde." });
        }
        await query(
            "INSERT INTO comentarios (nome, vinculo, mensagem, status) VALUES ($1,$2,$3,$4)",
            [nome, vinculo, mensagem, manual ? "pendente" : "aprovado"]
        );
        U.responder(res, 201, {
            ok: true,
            mensagem: manual
                ? "Comentário recebido! Ele aparecerá após a aprovação."
                : "Comentário publicado! Obrigado por participar."
        });
    } catch (e) { U.falhou(res, e); }
};
