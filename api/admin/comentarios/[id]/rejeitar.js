"use strict";
const { query } = require("../../../../lib/db");
const U = require("../../../../lib/util");

// POST /api/admin/comentarios/:id/rejeitar
module.exports = async function (req, res) {
    if (U.soMetodos(req, res, ["POST"]) || U.barraNaoAdmin(req, res)) return;
    try {
        const r = await query("UPDATE comentarios SET status='rejeitado' WHERE id=$1", [parseInt(req.query.id, 10) || 0]);
        if (!r.rowCount) return U.responder(res, 404, { erro: "Comentário não encontrado." });
        U.responder(res, 200, { ok: true });
    } catch (e) { U.falhou(res, e); }
};
