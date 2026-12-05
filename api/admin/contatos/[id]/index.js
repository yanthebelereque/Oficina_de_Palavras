"use strict";
const { query } = require("../../../../lib/db");
const U = require("../../../../lib/util");

// DELETE /api/admin/contatos/:id
module.exports = async function (req, res) {
    if (U.soMetodos(req, res, ["DELETE"]) || U.barraNaoAdmin(req, res)) return;
    try {
        await query("DELETE FROM contatos WHERE id=$1", [parseInt(req.query.id, 10) || 0]);
        U.responder(res, 200, { ok: true });
    } catch (e) { U.falhou(res, e); }
};
