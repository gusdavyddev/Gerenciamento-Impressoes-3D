# Gerenciamento de Impressões 3D

Aplicação web completa desenvolvida para a disciplina de **Programação Avançada (2026.2)** — Bacharelado em Engenharia de Mecatrônica (IFCE - Campus Fortaleza), referente à **Proposta 5: Gerenciamento de Impressões 3D**.

## Funcionalidades

- **CRUD Completo de Impressoras**: Cadastro, listagem, edição e exclusão de impressoras 3D (nome, modelo, material e status ativo/inativo).
- **CRUD Completo de Solicitações (Relacionamento 1:N)**: Cadastro, consulta (com filtro por impressora), atualização de situação (`pendente`, `imprimindo`, `concluída`) e exclusão de pedidos de impressão vinculados a uma impressora.
- **Upload e Download de Arquivos `.STL`**: Envio de modelos 3D no formato `.stl` vinculados às solicitações, armazenamento em diretório local no servidor com nomes únicos (UUID) e download direto pela interface.
- **Visualização Gráfica**: Gráfico de barras exibindo a distribuição das solicitações por situação.
- **Containerização**: Ambiente pronto para execução via Docker e Docker Compose com persistência do banco SQLite e dos arquivos enviados.

## Tecnologias Utilizadas

- **Backend**: Python 3.11, FastAPI, SQLModel, SQLite, Uvicorn.
- **Frontend**: React, Vite, Recharts.
- **Infraestrutura**: Docker e Docker Compose.

---

## Executando com Docker

### Pré-requisitos
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (Windows/macOS) ou Docker Engine + Docker Compose (Linux) em execução.

### Passo a passo

1. Clone o repositório e entre na pasta do projeto:
   ```bash
   git clone [https://github.com/gusdavyddev/Gerenciamento-Impressoes-3D.git](https://github.com/gusdavyddev/Gerenciamento-Impressoes-3D.git)
   cd gerenciamento-impressoes-3d