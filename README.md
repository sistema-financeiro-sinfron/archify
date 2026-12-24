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
| Mudar ou criar um módulo do servidor | Editar `conteudo/modulos.yaml` e colocar o módulo em um dos diagramas `modulos*.yaml` |
| Mudar uma tabela do banco | Editar `conteudo/banco.yaml` |
| Mudar um campo de uma tabela | Editar `conteudo/campos.yaml` |
| Mudar ou criar um fluxo | Editar `conteudo/fluxos.yaml` |
| Mudar o jeito de programar | Editar `conteudo/paginas/codigo.yaml` |
| Mudar como uma meta é cumprida | Editar `conteudo/paginas/qualidade.yaml` |
| Trocar uma tecnologia | Editar `conteudo/tecnologias.yaml` |
| Mudar cores, letras e cantos | Editar `src/tokens.css` |

As peças e as setas são posicionadas sozinhas. Para escolher o lugar, use `lugar: [coluna, linha]` em todas as peças do diagrama. Com `largo: 3` ou `alto: 2`, a peça ocupa mais de uma coluna ou linha.

Para dividir um nível em abas, crie um arquivo para cada aba, com a mesma `area` e com `aba` e `ordem`.

A montagem para e mostra o erro quando:

- uma ligação cita uma peça que não existe;
- um requisito funcional não está em nenhum módulo;
- um requisito não funcional não está nas metas de qualidade;
- um módulo não aparece em nenhum desenho;
- dois módulos dependem um do outro em círculo;
- um requisito funcional não tem tabela no banco e não está em `sem_tabela`;
- uma tabela liga direto na tabela de outro módulo;
- uma tabela não tem campos, repete um campo ou foge do padrão de nomes;
- um campo `ID_` não aponta para nenhuma tabela, ou uma ligação do desenho não tem o campo dela;
- um passo de um fluxo usa a tabela de outro módulo, ou dois módulos que não se falam no nível 3;
- as setas do mapa geral do banco não batem com os códigos guardados.

## Tipos de peça

| `tipo` | Elemento do C4 | Forma |
| --- | --- | --- |
| `pessoa` | Pessoa | Silhueta |
| `sistema` | Sistema de software | Cartão azul cheio |
| `externo` | Sistema externo | Cartão cinza tracejado |
| `conteiner` | Contêiner | Cartão branco com ícone |
| `dados` | Contêiner que guarda dados | Cilindro |
| `componente` | Componente (um módulo) | Cartão branco, verde se for hexagonal e azul se for em camadas |

## Pastas

- `conteudo/`: os textos e os diagramas
- `src/`: as cores, a aparência e o funcionamento do site
- `ferramentas/`: o programa que monta o site
