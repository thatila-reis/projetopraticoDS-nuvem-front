import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DataService } from '../../data.service';

interface Aviso {
  titulo: string;
  publico: string;
  data: string;
  prioridade: string;
  descricao: string;
  status: string;
}

@Component({
  selector:'app-avisos',
  standalone:true,
  imports:[CommonModule, FormsModule, RouterLink],
  templateUrl:'./avisos.html',
  styleUrl:'./avisos.css'
})
export class Avisos implements OnInit {
  constructor(public dataService:DataService){}

  titulo='';
  publico='Todos';
  data='';
  prioridade='Normal';
  descricao='';
  status='Publicado';
  pesquisa='';
  mensagem='';
  editando=-1;
  carregando=false;

  lista:Aviso[]=[];

  async ngOnInit(){
    this.atualizarListaLocal();
    this.carregando=true;
    try{
      await this.dataService.carregarAvisos();
      await this.dataService.carregarTorres().catch(() => []);
      await this.dataService.carregarApartamentos().catch(() => []);
      this.atualizarListaLocal();
    }finally{
      this.carregando=false;
    }
  }

  get filtrados(){
    if(this.dataService.avisos.length && this.lista.length !== this.dataService.avisos.length){
      this.atualizarListaLocal();
    }
    const termo=this.pesquisa.trim().toLowerCase();
    if(!termo){
      return this.lista;
    }
    return this.lista.filter(item =>
      item.titulo.toLowerCase().includes(termo) ||
      item.publico.toLowerCase().includes(termo) ||
      item.prioridade.toLowerCase().includes(termo) ||
      item.status.toLowerCase().includes(termo)
    );
  }

  get opcoesPublico(){
    return ['Todos', ...this.dataService.torres.map(torre => torre.descricao)];
  }

  async cadastrar(){
    if(this.editando>=0){
      this.salvar();
      return;
    }
    if(!this.titulo || !this.data || !this.descricao){
      this.mensagem='Preencha todos os campos obrigatorios.';
      return;
    }
    await this.dataService.criarAviso({
      titulo:this.titulo,
      publico:this.publico,
      data:this.data,
      prioridade:this.prioridade,
      descricao:this.descricao,
      status:this.status
    });
    this.atualizarListaLocal();
    this.mensagem='Aviso cadastrado com sucesso.';
    this.limpar();
  }

  editar(indice:number){
    const item=this.lista[indice];
    this.titulo=item.titulo;
    this.publico=item.publico;
    this.data=item.data;
    this.prioridade=item.prioridade;
    this.descricao=item.descricao;
    this.status=item.status;
    this.editando=indice;
    this.mensagem='Editando aviso selecionado.';
  }

  async salvar(){
    if(!this.titulo || !this.data || !this.descricao){
      this.mensagem='Preencha todos os campos obrigatorios.';
      return;
    }
    await this.dataService.atualizarAviso({
      ...(this.lista[this.editando] as any),
      titulo:this.titulo,
      publico:this.publico,
      data:this.data,
      prioridade:this.prioridade,
      descricao:this.descricao,
      status:this.status
    });
    this.atualizarListaLocal();
    this.editando=-1;
    this.mensagem='Aviso atualizado com sucesso.';
    this.limpar();
  }

  async remover(indice:number){
    await this.dataService.removerAviso(this.lista[indice] as any);
    this.atualizarListaLocal();
    this.cancelarEdicao();
    this.mensagem='Aviso removido.';
  }

  limpar(){
    this.titulo='';
    this.publico='Todos';
    this.data='';
    this.prioridade='Normal';
    this.descricao='';
    this.status='Publicado';
  }

  cancelarEdicao(){
    this.editando=-1;
    this.limpar();
  }

  private atualizarListaLocal(){
    this.lista=[...this.dataService.avisosVisiveis];
  }
}
