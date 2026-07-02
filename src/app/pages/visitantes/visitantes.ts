import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DataService } from '../../data.service';

interface Visitante {
  nome: string;
  documento: string;
  apartamento: string;
  morador: string;
  entrada: string;
  status: string;
}

@Component({
  selector:'app-visitantes',
  standalone:true,
  imports:[CommonModule, FormsModule, RouterLink],
  templateUrl:'./visitantes.html',
  styleUrl:'./visitantes.css'
})
export class Visitantes implements OnInit {
  constructor(public data:DataService){}

  nome='';
  documento='';
  apartamento='';
  morador='';
  entrada='';
  status='Autorizado';
  pesquisa='';
  mensagem='';
  editando=-1;
  carregando=false;

  lista:Visitante[]=[];

  async ngOnInit(){
    this.atualizarListaLocal();
    this.carregando=true;
    try{
      await this.data.carregarVisitantes();
      this.atualizarListaLocal();
    }finally{
      this.carregando=false;
    }
    if(this.data.ehMorador){
      this.apartamento=this.data.apartamentoAtual;
      this.morador=this.data.usuarioAtual?.nome || '';
    }
  }

  get filtrados(){
    if(this.data.visitantes.length && this.lista.length !== this.data.visitantes.length){
      this.atualizarListaLocal();
    }
    const termo=this.pesquisa.trim().toLowerCase();
    const base=this.data.ehMorador
      ? this.lista.filter(item => item.apartamento === this.data.apartamentoAtual)
      : this.lista;

    if(!termo){
      return base;
    }
    return base.filter(item =>
      item.nome.toLowerCase().includes(termo) ||
      item.apartamento.toLowerCase().includes(termo) ||
      item.status.toLowerCase().includes(termo)
    );
  }

  async cadastrar(){
    if(this.editando>=0){
      this.salvar();
      return;
    }
    if(!this.nome || !this.documento || !this.apartamento || !this.morador || !this.entrada){
      this.mensagem='Preencha todos os campos obrigatorios.';
      return;
    }
    if(this.data.ehMorador && this.apartamento !== this.data.apartamentoAtual){
      this.mensagem='Morador so pode cadastrar visitante do proprio apartamento.';
      return;
    }
    await this.data.criarVisitante({
      nome:this.nome,
      documento:this.documento,
      apartamento:this.apartamento,
      morador:this.morador,
      entrada:this.entrada,
      status:this.status
    });
    this.atualizarListaLocal();
    this.mensagem='Visitante cadastrado com sucesso.';
    this.limpar();
  }

  editar(indice:number){
    const item=this.lista[indice];
    this.nome=item.nome;
    this.documento=item.documento;
    this.apartamento=item.apartamento;
    this.morador=item.morador;
    this.entrada=item.entrada;
    this.status=item.status;
    this.editando=indice;
    this.mensagem='Editando visitante selecionado.';
  }

  async salvar(){
    if(!this.nome || !this.documento || !this.apartamento || !this.morador || !this.entrada){
      this.mensagem='Preencha todos os campos obrigatorios.';
      return;
    }
    if(this.data.ehMorador && this.apartamento !== this.data.apartamentoAtual){
      this.mensagem='Morador so pode alterar visitante do proprio apartamento.';
      return;
    }
    await this.data.atualizarVisitante({
      ...(this.lista[this.editando] as any),
      nome:this.nome,
      documento:this.documento,
      apartamento:this.apartamento,
      morador:this.morador,
      entrada:this.entrada,
      status:this.status
    });
    this.atualizarListaLocal();
    this.editando=-1;
    this.mensagem='Visitante atualizado com sucesso.';
    this.limpar();
  }

  async remover(indice:number){
    await this.data.removerVisitante(this.lista[indice] as any);
    this.atualizarListaLocal();
    this.cancelarEdicao();
    this.mensagem='Visitante removido.';
  }

  async registrarSaida(indice:number){
    this.lista[indice].status='Saiu';
    await this.data.atualizarVisitante(this.lista[indice] as any);
    this.atualizarListaLocal();
    this.mensagem='Saida registrada.';
  }

  limpar(){
    this.nome='';
    this.documento='';
    this.apartamento=this.data.ehMorador ? this.data.apartamentoAtual : '';
    this.morador=this.data.ehMorador ? (this.data.usuarioAtual?.nome || '') : '';
    this.entrada='';
    this.status='Autorizado';
  }

  cancelarEdicao(){
    this.editando=-1;
    this.limpar();
  }

  private atualizarListaLocal(){
    this.lista=[...this.data.visitantes];
  }
}
