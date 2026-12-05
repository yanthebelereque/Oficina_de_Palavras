"use strict";
const { Pool } = require("pg");

let pool = null;
let esquemaPronto = null;

function obterPool() {
    if (pool) return pool;
    const bruta = process.env.DATABASE_URL || process.env.POSTGRES_URL;
    if (!bruta) throw new Error("DATABASE_URL não configurada");
    const url = new URL(bruta);
    // o SSL é configurado abaixo; estes parâmetros da URL só atrapalham o driver
    url.searchParams.delete("sslmode");
    url.searchParams.delete("channel_binding");
    const local = /^(localhost|127\.0\.0\.1)$/.test(url.hostname);
    pool = new Pool({
        connectionString: url.toString(),
        ssl: local ? false : { rejectUnauthorized: false },
        max: 1,                    // funções serverless: 1 conexão por instância
        idleTimeoutMillis: 10000
    });
    return pool;
}

// Cria as tabelas na primeira chamada (não precisa rodar SQL manualmente)
function garantirEsquema() {
    if (!esquemaPronto) {
        esquemaPronto = obterPool().query(`
            CREATE TABLE IF NOT EXISTS comentarios (
                id        SERIAL PRIMARY KEY,
                nome      TEXT NOT NULL,
                vinculo   TEXT NOT NULL,
                mensagem  TEXT NOT NULL,
                foto      TEXT,
                status    TEXT NOT NULL DEFAULT 'pendente',
                criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
            );
            ALTER TABLE comentarios ADD COLUMN IF NOT EXISTS foto TEXT;
            CREATE TABLE IF NOT EXISTS contatos (
                id        SERIAL PRIMARY KEY,
                nome      TEXT NOT NULL,
                email     TEXT NOT NULL,
                mensagem  TEXT NOT NULL,
                lido      BOOLEAN NOT NULL DEFAULT false,
                criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
            );
            CREATE TABLE IF NOT EXISTS envios (
                id        SERIAL PRIMARY KEY,
                tipo      TEXT NOT NULL,
                ip_hash   TEXT NOT NULL,
                criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
            );
        `).catch(function (e) { esquemaPronto = null; throw e; });
    }
    return esquemaPronto;
}

async function query(texto, params) {
    await garantirEsquema();
    return obterPool().query(texto, params);
}

module.exports = { query };
