# <img src="assets/icon.png" alt="Ollama Desktop" width="40" align="center" /> Ollama Desktop

Cliente desktop para interação com o Ollama local, construído com Electron, TypeScript e Vite. A aplicação oferece uma interface de chat com histórico persistente, configuração de endpoint e modelo, alternância de tema e experiência otimizada para macOS.

## Sumário

- [Visão geral](#visão-geral)
- [Principais recursos](#principais-recursos)
- [Galeria de telas](#galeria-de-telas)
- [Stack utilizada](#stack-utilizada)
- [Pré-requisitos](#pré-requisitos)
- [Instalação](#instalação)
- [Configuração do Ollama](#configuração-do-ollama)
- [Como executar](#como-executar)
- [Build e distribuição](#build-e-distribuição)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Persistência de dados](#persistência-de-dados)
- [Fluxo de uso](#fluxo-de-uso)
- [Scripts disponíveis](#scripts-disponíveis)
- [Solução de problemas](#solução-de-problemas)
- [Licença](#licença)
- [Autor](#autor)

## Visão geral

O `Ollama Desktop` encapsula o uso do Ollama em uma aplicação desktop simples e direta. O app foi projetado para conversar com modelos locais por meio da API HTTP do Ollama, mantendo histórico de conversas em banco SQLite local e permitindo ajustar a URL do servidor, o modelo padrão e o tema visual pela interface.

## Principais recursos

- Chat desktop integrado com o Ollama local.
- Histórico de conversas persistido em SQLite.
- Criação automática de novas conversas.
- Exclusão de conversas pela barra lateral.
- Configuração da URL base do Ollama.
- Configuração do modelo padrão a ser utilizado.
- Alternância entre tema escuro e tema claro.
- Renderização de respostas em Markdown com sanitização de HTML.
- Botão para copiar respostas geradas.
- Empacotamento para macOS com `electron-builder`.

## Galeria de telas

### Visão geral do sistema

![Visão geral do sistema](assets/readme/sistema.gif)

### Tema escuro

![Tela principal em tema escuro](assets/readme/tema_escuro.png)

### Tema claro

![Tela principal em tema claro](assets/readme/tema_claro.png)

### Configurações

![Tela de configurações](assets/readme/configuracoes.png)

## Stack utilizada

- Electron
- TypeScript
- Vite
- Electron Forge
- Electron Builder
- SQLite nativo via `node:sqlite`
- Marked
- DOMPurify

## Pré-requisitos

Antes de iniciar, garanta que o ambiente possua:

- Node.js 22 ou superior
- npm 10 ou superior
- Ollama instalado e em execução localmente
- macOS para gerar os artefatos `.dmg` já configurados no projeto

## Instalação

1. Clone o repositório:

```bash
git clone <url-do-repositorio>
cd ollama-desktop
```

2. Instale as dependências:

```bash
npm install
```

3. Inicie o Ollama localmente:

```bash
ollama serve
```

4. Baixe ao menos um modelo para uso:

```bash
ollama pull gemma3:4b
```

Opcionalmente, também é possível usar outro modelo já previsto na interface:

```bash
ollama pull qwen2.5-coder:3b
```

## Configuração do Ollama

Por padrão, a aplicação inicia com os seguintes valores:

- URL base: `http://localhost:11434`
- Modelo: `gemma3:4b`
- Tema: `dark`

Essas opções podem ser alteradas em `Configurações` dentro da própria aplicação.

Se o Ollama estiver em outro host ou porta, ajuste a URL base para o endpoint correto, por exemplo:

```text
http://192.168.0.10:11434
```

## Como executar

Para rodar a aplicação em modo de desenvolvimento:

```bash
npm start
```

Isso inicia o Electron Forge com Vite, carregando a interface desktop da aplicação.

## Build e distribuição

### Empacotar a aplicação

```bash
npm run package
```

### Gerar build macOS

```bash
npm run dist
```

### Gerar DMG

```bash
npm run dist:dmg
```

### Gerar build universal para macOS

```bash
npm run dist:universal
```

Os artefatos são gerados no diretório `dist/`.

## Estrutura do projeto

```text
.
├── assets/
│   ├── icon.png
│   ├── icon.icns
│   └── readme/
├── src/
│   ├── interfaces/
│   ├── index.css
│   ├── index.html
│   ├── main.ts
│   ├── preload.ts
│   └── renderer.ts
├── forge.config.ts
├── package.json
└── README.md
```

### Responsabilidade dos arquivos principais

- `src/main.ts`: processo principal do Electron, criação da janela, IPC e persistência SQLite.
- `src/preload.ts`: ponte segura entre renderer e main process.
- `src/renderer.ts`: lógica da interface, envio de mensagens, renderização do chat e configurações.
- `src/index.html`: estrutura base da aplicação.
- `src/index.css`: estilos visuais, temas e layout.

## Persistência de dados

A aplicação armazena localmente:

- Conversas
- Mensagens
- Configurações do app

Os dados são persistidos em um banco SQLite criado no diretório de dados do usuário do Electron, em um arquivo chamado:

```text
conversations.sqlite
```

O banco contém tabelas para:

- `conversations`
- `messages`
- `settings`

## Fluxo de uso

1. Abra a aplicação.
2. Clique em `Nova conversa` caso queira iniciar um chat novo.
3. Digite sua pergunta no campo inferior.
4. Clique em `Enviar`.
5. Aguarde a resposta do modelo local.
6. Use `Configurações` para alterar a URL do Ollama, o modelo ou o tema.
7. Use a barra lateral para revisitar ou excluir conversas anteriores.

## Scripts disponíveis

- `npm start`: inicia a aplicação em desenvolvimento.
- `npm run package`: empacota a aplicação com Electron Forge.
- `npm run make`: gera instaladores com Electron Forge.
- `npm run publish`: publica via Electron Forge.
- `npm run lint`: executa o lint do projeto.
- `npm run dist`: gera build macOS com Electron Builder.
- `npm run dist:dmg`: gera imagem `.dmg`.
- `npm run dist:universal`: gera build universal para macOS.

## Solução de problemas

### Erro ao conectar ao Ollama local

Verifique se o serviço está em execução:

```bash
ollama serve
```

Confirme também se a URL configurada no app corresponde ao endpoint do Ollama.

### Modelo não responde

Verifique se o modelo foi baixado:

```bash
ollama list
```

Se necessário, faça o download:

```bash
ollama pull gemma3:4b
```

### Aplicação abre sem histórico

O histórico é salvo localmente no diretório de dados do Electron. Se esse diretório for removido ou se a aplicação estiver sendo executada em outro usuário/máquina, um novo banco será criado.

### Problemas no build para macOS

Certifique-se de executar os comandos de distribuição em ambiente macOS, pois o projeto já está configurado com ícone `.icns` e alvo `.dmg`.

## Licença

Este projeto declara a licença `MIT` no arquivo `package.json`.

## Autor

**Lucas Feitozas**  
lucasfeitozas@gmail.com
