import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DataService } from '../../data.service';

interface Porteiro {
  nome: string;
  cpf: string;
  telefone: string;
  turno: string;
  status: string;
}

@Component({
  selector:'app-porteiros',
  standalone:true,
  imports:[CommonModule, FormsModule, RouterLink],
  templateUrl:'./porteiros.html',
  styleUrl:'./porteiros.css'
})
export class Porteiros implements OnInit {
  constructor(private data:DataService){}

  nome='';
  cpf='';
  telefone='';
  turno='Diurno';
  status='Ativo';
  pesquisa='';
  mensagem='';
  editando=-1;
  carregando=false;

  lista:Porteiro[]=[];

  async ngOnInit(){
    this.atualizarListaLocal();
    this.carregando=true;
    try{
      await this.data.carregarPorteiros();
      this.atualizarListaLocal();
    }finally{
      this.carregando=false;
    }
  }

  get filtrados(){
    if(this.data.porteiros.length && this.lista.length !== this.data.porteiros.length){
      this.atualizarListaLocal();
    }
    const termo=this.pesquisa.trim().toLowerCase();
    if(!termo){
      return this.lista;
    }
    return this.lista.filter(item =>
      item.nome.toLowerCase().includes(termo) ||
      item.cpf.toLowerCase().includes(termo) ||
      item.turno.toLowerCase().includes(termo) ||
      item.status.toLowerCase().includes(termo)
    );
  }

  async cadastrar(){
    if(this.editando>=0){
      this.salvar();
      return;
    }
    if(!this.nome || !this.cpf || !this.telefone){
      this.mensagem='Preencha todos os campos obrigatorios.';
      return;
    }
    await this.data.criarPorteiro({
      nome:this.nome,
      cpf:this.cpf,
      telefone:this.telefone,
      turno:this.turno,
      status:this.status
    });
    this.atualizarListaLocal();
    this.mensagem='Porteiro cadastrado com sucesso.';
    this.limpar();
  }

  editar(indice:number){
    const item=this.lista[indice];
    this.nome=item.nome;
    this.cpf=item.cpf;
    this.telefone=item.telefone;
    this.turno=item.turno;
    this.status=item.status;
    this.editando=indice;
    this.mensagem='Editando porteiro selecionado.';
  }

  async salvar(){
    if(!this.nome || !this.cpf || !this.telefone){
      this.mensagem='Preencha todos os campos obrigatorios.';
      return;
    }
    await this.data.atualizarPorteiro({
      ...(this.lista[this.editando] as any),
      nome:this.nome,
      cpf:this.cpf,
      telefone:this.telefone,
      turno:this.turno,
      status:this.status
    });
    this.atualizarListaLocal();
    this.editando=-1;
    this.mensagem='Porteiro atualizado com sucesso.';
    this.limpar();
  }

  async remover(indice:number){
    await this.data.removerPorteiro(this.lista[indice] as any);
    this.atualizarListaLocal();
    this.cancelarEdicao();
    this.mensagem='Porteiro removido.';
  }

  limpar(){
    this.nome='';
    this.cpf='';
    this.telefone='';
    this.turno='Diurno';
    this.status='Ativo';
  }

  cancelarEdicao(){
    this.editando=-1;
    this.limpar();
  }

  private atualizarListaLocal(){
    this.lista=[...this.data.porteiros];
  }
}
