import os
from uuid import uuid4
from typing import List
from contextlib import asynccontextmanager

from fastapi import FastAPI, Depends, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from sqlmodel import Session, select

from database import create_db_and_tables, get_session
from models import (
    Impressora,
    ImpressoraCreate,
    ImpressoraUpdate,
    Solicitacao,
    SolicitacaoCreate,
    SolicitacaoUpdate,
)

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)


@asynccontextmanager
async def lifespan(app: FastAPI):
    create_db_and_tables()
    yield


app = FastAPI(
    title="API - Gerenciamento de Impressões 3D",
    description="Trabalho Final de Programação Avançada - Proposta 5",
    lifespan=lifespan,
)

# Configuração para o frontend em Vite
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)



# Impressoras


@app.post("/impressoras", response_model=Impressora, status_code=201)
def criar_impressora(impressora: ImpressoraCreate, session: Session = Depends(get_session)):
    db_impressora = Impressora.model_validate(impressora)
    session.add(db_impressora)
    session.commit()
    session.refresh(db_impressora)
    return db_impressora


@app.get("/impressoras", response_model=List[Impressora])
def listar_impressoras(session: Session = Depends(get_session)):
    return session.exec(select(Impressora)).all()


@app.get("/impressoras/{impressora_id}", response_model=Impressora)
def obter_impressora(impressora_id: int, session: Session = Depends(get_session)):
    impressora = session.get(Impressora, impressora_id)
    if not impressora:
        raise HTTPException(status_code=404, detail="Impressora não encontrada.")
    return impressora


@app.put("/impressoras/{impressora_id}", response_model=Impressora)
def atualizar_impressora(
    impressora_id: int, dados: ImpressoraUpdate, session: Session = Depends(get_session)
):
    impressora = session.get(Impressora, impressora_id)
    if not impressora:
        raise HTTPException(status_code=404, detail="Impressora não encontrada.")
    dados_dict = dados.model_dump(exclude_unset=True)
    for key, value in dados_dict.items():
        setattr(impressora, key, value)
    session.add(impressora)
    session.commit()
    session.refresh(impressora)
    return impressora


@app.delete("/impressoras/{impressora_id}", status_code=204)
def deletar_impressora(impressora_id: int, session: Session = Depends(get_session)):
    impressora = session.get(Impressora, impressora_id)
    if not impressora:
        raise HTTPException(status_code=404, detail="Impressora não encontrada.")
    # Remove arquivos STL vinculados antes de deletar em sequência
    for sol in impressora.solicitacoes:
        if sol.arquivo_stl:
            caminho = os.path.join(UPLOAD_DIR, sol.arquivo_stl)
            if os.path.exists(caminho):
                os.remove(caminho)
    session.delete(impressora)
    session.commit()



# Solicitação de Impressões


@app.post("/solicitacoes", response_model=Solicitacao, status_code=201)
def criar_solicitacao(solicitacao: SolicitacaoCreate, session: Session = Depends(get_session)):
    impressora = session.get(Impressora, solicitacao.impressora_id)
    if not impressora:
        raise HTTPException(status_code=404, detail="Impressora vinculada não encontrada.")
    db_solicitacao = Solicitacao.model_validate(solicitacao)
    session.add(db_solicitacao)
    session.commit()
    session.refresh(db_solicitacao)
    return db_solicitacao


@app.get("/solicitacoes", response_model=List[Solicitacao])
def listar_solicitacoes(impressora_id: int | None = None, session: Session = Depends(get_session)):
    query = select(Solicitacao)
    if impressora_id is not None:
        query = query.where(Solicitacao.impressora_id == impressora_id)
    return session.exec(query).all()


@app.get("/solicitacoes/{solicitacao_id}", response_model=Solicitacao)
def obter_solicitacao(solicitacao_id: int, session: Session = Depends(get_session)):
    solicitacao = session.get(Solicitacao, solicitacao_id)
    if not solicitacao:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada.")
    return solicitacao


@app.put("/solicitacoes/{solicitacao_id}", response_model=Solicitacao)
def atualizar_solicitacao(
    solicitacao_id: int, dados: SolicitacaoUpdate, session: Session = Depends(get_session)
):
    solicitacao = session.get(Solicitacao, solicitacao_id)
    if not solicitacao:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada.")
    dados_dict = dados.model_dump(exclude_unset=True)
    if "impressora_id" in dados_dict:
        if not session.get(Impressora, dados_dict["impressora_id"]):
            raise HTTPException(status_code=404, detail="Nova impressora não encontrada.")
    for key, value in dados_dict.items():
        setattr(solicitacao, key, value)
    session.add(solicitacao)
    session.commit()
    session.refresh(solicitacao)
    return solicitacao


@app.delete("/solicitacoes/{solicitacao_id}", status_code=204)
def deletar_solicitacao(solicitacao_id: int, session: Session = Depends(get_session)):
    solicitacao = session.get(Solicitacao, solicitacao_id)
    if not solicitacao:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada.")
    if solicitacao.arquivo_stl:
        caminho = os.path.join(UPLOAD_DIR, solicitacao.arquivo_stl)
        if os.path.exists(caminho):
            os.remove(caminho)
    session.delete(solicitacao)
    session.commit()



# Uplaod e download de .stl


@app.post("/solicitacoes/{solicitacao_id}/arquivo", response_model=Solicitacao)
async def upload_arquivo_stl(
    solicitacao_id: int,
    file: UploadFile = File(...),
    session: Session = Depends(get_session),
):
    solicitacao = session.get(Solicitacao, solicitacao_id)
    if not solicitacao:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada.")

    if not file.filename or not file.filename.lower().endswith(".stl"):
        raise HTTPException(status_code=400, detail="Apenas arquivos com extensão .stl são permitidos.")

    # Remove arquivo anterior se existir
    if solicitacao.arquivo_stl:
        caminho_antigo = os.path.join(UPLOAD_DIR, solicitacao.arquivo_stl)
        if os.path.exists(caminho_antigo):
            os.remove(caminho_antigo)

    nome_unico = f"{uuid4().hex}.stl"
    caminho_destino = os.path.join(UPLOAD_DIR, nome_unico)

    conteudo = await file.read()
    with open(caminho_destino, "wb") as f:
        f.write(conteudo)

    solicitacao.arquivo_stl = nome_unico
    session.add(solicitacao)
    session.commit()
    session.refresh(solicitacao)
    return solicitacao


@app.get("/solicitacoes/{solicitacao_id}/arquivo")
def download_arquivo_stl(solicitacao_id: int, session: Session = Depends(get_session)):
    solicitacao = session.get(Solicitacao, solicitacao_id)
    if not solicitacao:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada.")
    if not solicitacao.arquivo_stl:
        raise HTTPException(status_code=404, detail="Nenhum arquivo STL vinculado a esta solicitação.")

    caminho_arquivo = os.path.join(UPLOAD_DIR, solicitacao.arquivo_stl)
    if not os.path.exists(caminho_arquivo):
        raise HTTPException(status_code=404, detail="Arquivo físico não encontrado no servidor.")

    return FileResponse(
        path=caminho_arquivo,
        media_type="application/octet-stream",
        filename=f"peca_{solicitacao_id}_{solicitacao.arquivo_stl}",
    )