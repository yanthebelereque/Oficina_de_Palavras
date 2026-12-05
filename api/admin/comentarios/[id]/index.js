"use strict";
const { query } = require("../../../../lib/db");
const U = require("../../../../lib/util");

// DELETE /api/admin/comentarios/:id
module.exports = async function (req, res) {
    if (U.soMetodos(req, res, ["DELETE"]) || U.barraNaoAdmin(req, res)) return;
    try {
        const r = await query("DELETE FROM comentarios WHERE id=$1", [parseInt(req.query.id, 10) || 0]);
        if (!r.rowCount) return U.responder(res, 404, { erro: "Comentário não encontrado." });
        U.responder(res, 200, { ok: true });
    } catch (e) { U.falhou(res, e); }
};
