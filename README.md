# Arquitetura do Sinfron

Site com os diagramas C4 e as escolhas da arquitetura. Tudo sai dos arquivos de texto da pasta `conteudo`.

**Site:** https://sistema-financeiro-sinfron.github.io/archify/

## Como abrir

```bash
npm install
npm run build
```

Depois, abra `dist/index.html` no navegador.

Cada mudança na `main` monta o site e coloca a versão nova no ar.

## Como colocar algo novo

| Quero | O que fazer |
| --- | --- |
| Mudar um texto, uma peça ou uma ligação | Editar o arquivo em `conteudo/` |
| Criar um diagrama | Criar `conteudo/diagramas/nome.yaml` e marcar a área como `pronto` em `conteudo/site.yaml` |
| Trocar uma tecnologia | Editar `conteudo/tecnologias.yaml` |
| Mudar cores, letras e cantos | Editar `src/tokens.css` |

As peças e as setas são posicionadas sozinhas. Para escolher o lugar, use `lugar: [coluna, linha]` em todas as peças do diagrama. Se uma ligação citar uma peça que não existe, a montagem para e mostra o erro.

## Tipos de peça

| `tipo` | Elemento do C4 | Forma |
| --- | --- | --- |
| `pessoa` | Pessoa | Silhueta |
| `sistema` | Sistema de software | Cartão azul cheio |
| `externo` | Sistema externo | Cartão cinza tracejado |
| `conteiner` | Contêiner | Cartão branco com ícone |
| `dados` | Contêiner que guarda dados | Cilindro |

## Pastas

- `conteudo/`: os textos e os diagramas
- `src/`: as cores, a aparência e o funcionamento do site
- `ferramentas/`: o programa que monta o site
