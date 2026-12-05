"use strict";
const { query } = require("../../../lib/db");
const U = require("../../../lib/util");

module.exports = async function (req, res) {
    if (U.soMetodos(req, res, ["GET"]) || U.barraNaoAdmin(req, res)) return;
    try {
        const r = await query("SELECT * FROM contatos ORDER BY id DESC LIMIT 500");
        U.responder(res, 200, r.rows);
    } catch (e) { U.falhou(res, e); }
};
