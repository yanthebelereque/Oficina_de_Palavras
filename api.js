/* Endereço da API.
   - Deixe "" se o site e a API estiverem no MESMO servidor (caso do Docker deste projeto).
   - Se a API estiver em outro endereço, coloque aqui, ex.: "https://api.meusite.com.br" */
window.OFICINA_API = "";

window.oficinaApi = async function (caminho, opcoes) {
    const resposta = await fetch(window.OFICINA_API + caminho, opcoes);
    let dados = null;
    try { dados = await resposta.json(); } catch (e) { /* sem corpo */ }
    if (!resposta.ok) {
        throw new Error((dados && dados.erro) || "Não foi possível concluir. Tente novamente.");
    }
    return dados;
};

window.oficinaEnviar = function (caminho, corpo) {
    return window.oficinaApi(caminho, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(corpo)
    });
};
