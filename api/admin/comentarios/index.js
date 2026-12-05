"use strict";
const { query } = require("../../../lib/db");
const U = require("../../../lib/util");

module.exports = async function (req, res) {
    if (U.soMetodos(req, res, ["GET"]) || U.barraNaoAdmin(req, res)) return;
    try {
        const s = String(req.query.status || "");
        const status = ["pendente", "aprovado", "rejeitado"].includes(s) ? s : "pendente";
        const r = await query("SELECT * FROM comentarios WHERE status=$1 ORDER BY id DESC LIMIT 500", [status]);
        U.responder(res, 200, r.rows);
    } catch (e) { U.falhou(res, e); }
};
