"use strict";
const { query } = require("../../../../lib/db");
const U = require("../../../../lib/util");

// POST /api/admin/contatos/:id/lido
module.exports = async function (req, res) {
    if (U.soMetodos(req, res, ["POST"]) || U.barraNaoAdmin(req, res)) return;
    try {
        await query("UPDATE contatos SET lido=true WHERE id=$1", [parseInt(req.query.id, 10) || 0]);
        U.responder(res, 200, { ok: true });
    } catch (e) { U.falhou(res, e); }
};
