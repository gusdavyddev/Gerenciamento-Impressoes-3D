from typing import Optional, List
from datetime import date
from enum import Enum
from sqlmodel import SQLModel, Field, Relationship


class SituacaoEnum(str, Enum):
    PENDENTE = "pendente"
    IMPRIMINDO = "imprimindo"
    CONCLUIDA = "concluída"


class ImpressoraBase(SQLModel):
    nome: str = Field(min_length=1, description="Ex.: Ender 3 - Lab 1")
    modelo: str = Field(min_length=1)
    material: str = Field(min_length=1, description="Ex.: PLA, PETG")
    ativa: bool = Field(default=True)


class Impressora(ImpressoraBase, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    solicitacoes: List["Solicitacao"] = Relationship(
        back_populates="impressora",
        sa_relationship_kwargs={"cascade": "all, delete-orphan"},
    )


class ImpressoraCreate(ImpressoraBase):
    pass


class ImpressoraUpdate(SQLModel):
    nome: Optional[str] = None
    modelo: Optional[str] = None
    material: Optional[str] = None
    ativa: Optional[bool] = None


class SolicitacaoBase(SQLModel):
    solicitante: str = Field(min_length=1)
    descricao_peca: str = Field(min_length=1)
    data_pedido: date
    situacao: SituacaoEnum = Field(default=SituacaoEnum.PENDENTE)
    impressora_id: int = Field(foreign_key="impressora.id")


class Solicitacao(SolicitacaoBase, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    arquivo_stl: Optional[str] = Field(default=None)
    impressora: Optional[Impressora] = Relationship(back_populates="solicitacoes")


class SolicitacaoCreate(SolicitacaoBase):
    pass


class SolicitacaoUpdate(SQLModel):
    solicitante: Optional[str] = None
    descricao_peca: Optional[str] = None
    data_pedido: Optional[date] = None
    situacao: Optional[SituacaoEnum] = None
    impressora_id: Optional[int] = None