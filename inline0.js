
    (function () {
        const form = document.getElementById("formComentario");
        const lista = document.getElementById("listaComentarios");
        const status = document.getElementById("cStatus");
        const botao = document.getElementById("cEnviar");
        const msg = document.getElementById("cMensagem");
        const contador = document.getElementById("cContador");
        const campoFoto = document.getElementById("cFoto");
        const fotoPreview = document.getElementById("cFotoPreview");
        const fotoImg = document.getElementById("cFotoImg");
        let fotoDataUrl = "";
        const paginacao = document.getElementById("paginacaoComentarios");
        const POR_PAGINA = 10;
        let paginaAtual = 1;
        let comentariosCarregados = [];

        msg.addEventListener("input", function () { contador.textContent = msg.value.length; });

        function formataData(texto) {
            const t = String(texto);
            const d = new Date(/(Z|[+-]\d\d:?\d\d)$/.test(t) ? t : t.replace(" ", "T") + "Z");
            return isNaN(d) ? "" : d.toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" });
        }

        const CORES = ["#2563eb", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6", "#0ea5e9"];

        function cor(nome) {
            let h = 0;
            for (let i = 0; i < nome.length; i++) { h = (h * 31 + nome.charCodeAt(i)) >>> 0; }
            return CORES[h % CORES.length];
        }

        function vazio(texto, icone) {
            lista.textContent = "";
            const box = document.createElement("div");
            box.className = "comment-empty";
            const i = document.createElement("span");
            i.setAttribute("aria-hidden", "true");
            i.textContent = icone;
            const p = document.createElement("p");
            p.textContent = texto;
            box.append(i, p);
            lista.appendChild(box);
        }

        function render(itens) {
            const total = document.getElementById("cTotal");
            comentariosCarregados = Array.isArray(itens) ? itens : [];
            const quantidade = comentariosCarregados.length;
            if (!quantidade) {
                total.hidden = true;
                paginacao.hidden = true;
                paginacao.textContent = "";
                vazio("Ainda não há comentários. Seja a primeira pessoa a comentar!", "💬");
                return;
            }
            const totalPaginas = Math.ceil(quantidade / POR_PAGINA);
            paginaAtual = Math.min(Math.max(1, paginaAtual), totalPaginas);
            total.hidden = false;
            total.textContent = quantidade + (quantidade === 1 ? " comentário" : " comentários");
            lista.textContent = "";
            const inicio = (paginaAtual - 1) * POR_PAGINA;
            comentariosCarregados.slice(inicio, inicio + POR_PAGINA).forEach(function (c) {
                const card = document.createElement("article");
                card.className = "comment-card";

                const avatar = document.createElement("div");
                avatar.className = "comment-avatar";
                avatar.style.background = cor(c.nome);
                avatar.textContent = (c.nome.trim().charAt(0) || "?").toUpperCase();
                avatar.setAttribute("aria-hidden", "true");

                const corpo = document.createElement("div");
                corpo.className = "comment-body";
                const topo = document.createElement("div");
                topo.className = "comment-top";
                const nome = document.createElement("strong");
                nome.textContent = c.nome;
                const tag = document.createElement("span");
                tag.className = "comment-tag";
                tag.textContent = c.vinculo;
                topo.append(nome, tag);
                const texto = document.createElement("p");
                texto.textContent = c.mensagem;
                const data = document.createElement("small");
                data.textContent = formataData(c.criado_em);
                corpo.append(topo, texto);
                if (c.foto) {
                    const foto = document.createElement("img");
                    foto.className = "comment-photo";
                    foto.src = c.foto;
                    foto.alt = "Foto anexada ao comentário de " + c.nome;
                    foto.loading = "lazy";
                    corpo.appendChild(foto);
                }
                corpo.appendChild(data);
                card.append(avatar, corpo);
                lista.appendChild(card);
            });
            paginacao.textContent = "";
            paginacao.hidden = totalPaginas <= 1;
            if (totalPaginas > 1) {
                function botaoPagina(rotulo, destino, desabilitado, atual) {
                    const b = document.createElement("button");
                    b.type = "button";
                    b.textContent = rotulo;
                    b.disabled = desabilitado;
                    if (atual) b.setAttribute("aria-current", "page");
                    b.addEventListener("click", function () {
                        paginaAtual = destino;
                        render(comentariosCarregados);
                    });
                    paginacao.appendChild(b);
                }
                botaoPagina("Anterior", paginaAtual - 1, paginaAtual === 1, false);
                for (let p = 1; p <= totalPaginas; p++) {
                    botaoPagina(String(p), p, false, p === paginaAtual);
                }
                botaoPagina("Próxima", paginaAtual + 1, paginaAtual === totalPaginas, false);
            }
        }

        function carregar() {
            window.oficinaApi("/api/comentarios")
                .then(render)
                .catch(function () {
                    vazio("Os comentários não puderam ser carregados agora.", "⚠️");
                });
        }

        function comprimirFoto(arquivo) {
            return new Promise(function (resolve, reject) {
                if (!arquivo) return resolve("");
                if (!/^image\/(jpeg|png|webp)$/.test(arquivo.type)) {
                    return reject(new Error("Escolha uma imagem JPG, PNG ou WebP."));
                }
                const leitor = new FileReader();
                leitor.onerror = function () { reject(new Error("Não foi possível ler a foto.")); };
                leitor.onload = function () {
                    const imagem = new Image();
                    imagem.onerror = function () { reject(new Error("A foto não pôde ser aberta.")); };
                    imagem.onload = function () {
                        const max = 1200;
                        const escala = Math.min(1, max / Math.max(imagem.width, imagem.height));
                        const canvas = document.createElement("canvas");
                        canvas.width = Math.max(1, Math.round(imagem.width * escala));
                        canvas.height = Math.max(1, Math.round(imagem.height * escala));
                        const ctx = canvas.getContext("2d");
                        ctx.drawImage(imagem, 0, 0, canvas.width, canvas.height);
                        const resultado = canvas.toDataURL("image/jpeg", 0.78);
                        if (resultado.length > 1700000) return reject(new Error("A foto ficou muito grande. Escolha uma imagem menor."));
                        resolve(resultado);
                    };
                    imagem.src = leitor.result;
                };
                leitor.readAsDataURL(arquivo);
            });
        }

        campoFoto.addEventListener("change", function () {
            const arquivo = campoFoto.files && campoFoto.files[0];
            fotoDataUrl = "";
            fotoPreview.hidden = true;
            if (!arquivo) return;
            comprimirFoto(arquivo).then(function (dados) {
                fotoDataUrl = dados;
                fotoImg.src = dados;
                fotoPreview.hidden = false;
            }).catch(function (err) {
                campoFoto.value = "";
                status.className = "form-status erro";
                status.textContent = err.message;
            });
        });
        document.getElementById("cFotoRemover").addEventListener("click", function () {
            campoFoto.value = "";
            fotoDataUrl = "";
            fotoImg.removeAttribute("src");
            fotoPreview.hidden = true;
        });

        form.addEventListener("submit", function (e) {
            e.preventDefault();
            status.className = "form-status";
            status.textContent = "";
            const dados = Object.fromEntries(new FormData(form));
            if (dados.nome.trim().length < 2 || dados.mensagem.trim().length < 3 || dados.mensagem.trim().length > 200) {
                status.classList.add("erro");
                status.textContent = "Preencha seu nome e escreva um comentário de 3 a 200 caracteres.";
                return;
            }
            botao.disabled = true;
            dados.foto = fotoDataUrl;
            window.oficinaEnviar("/api/comentarios", dados)
                .then(function (r) {
                    status.classList.add("ok");
                    status.textContent = (r && r.mensagem) || "Comentário enviado! Ele aparecerá após a aprovação.";
                    form.reset();
                    fotoDataUrl = "";
                    fotoPreview.hidden = true;
                    fotoImg.removeAttribute("src");
                    contador.textContent = "0";
                    paginaAtual = 1;
                    carregar();
                })
                .catch(function (err) {
                    status.classList.add("erro");
                    status.textContent = err.message;
                })
                .finally(function () { botao.disabled = false; });
        });

        carregar();
    })();
