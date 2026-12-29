# Treino Híbrido

App web pessoal para registrar musculação e corrida. Instala na Tela de Início do iPhone e funciona sem internet (menos os vídeos, que são do YouTube).

HTML, CSS e JavaScript puros: sem build e sem dependências.

## Publicar no GitHub Pages

1. Crie um repositório e envie o conteúdo desta pasta (o `index.html` precisa ficar na raiz).

   ```bash
   git init -b main
   git add .
   git commit -m "Treino Híbrido"
   git remote add origin https://github.com/SEU_USUARIO/treino-hibrido.git
   git push -u origin main
   ```

2. No repositório: **Settings > Pages > Deploy from a branch**, escolha `main` e `/ (root)`.
3. Em cerca de um minuto o app fica em `https://SEU_USUARIO.github.io/treino-hibrido/`.

No plano gratuito do GitHub, o Pages exige repositório público.

## Instalar no iPhone

1. Abra o endereço no **Safari**.
2. Compartilhar > **Adicionar à Tela de Início**.
3. Use sempre pelo ícone. O Safari e o app instalado guardam dados separados.

## Dados

Treinos, cargas, peso e altura ficam só no aparelho (`localStorage`) e nunca vão para o GitHub. Apagar o ícone apaga os dados: use **Evolução > Backup > Salvar cópia** antes. Não envie backups nem relatórios para o repositório (o `.gitignore` já os bloqueia).

## Mudar o app

| Arquivo | O que tem |
|---|---|
| `data.js` | Exercícios, vídeos, treinos A a E e corridas |
| `app.js` | Telas, registro, cronômetros e relatório |
| `pdf.js` | Gerador do PDF |
| `style.css` | Visual, claro e escuro |
| `sw.js` | Uso sem internet |

Os treinos de `data.js` valem para a primeira abertura. Depois disso, edite pelo app ou use **Editar treino > Voltar ao original**. Uma versão nova publicada aparece na segunda abertura do app.

Para testar no computador: `python3 -m http.server` e abra `http://localhost:8000`.

Fonte Archivo sob a SIL Open Font License (`fonts/LICENCA-Archivo.txt`).
