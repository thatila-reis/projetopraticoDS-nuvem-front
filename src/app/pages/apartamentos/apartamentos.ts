import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DataService } from '../../data.service';

interface Apartamento {
  numero: string;
  torre: string;
  andar: string;
  vagas: string;
  status: string;
}

@Component({
  selector:'app-apartamentos',
  standalone:true,
  imports:[CommonModule, FormsModule, RouterLink],
  templateUrl:'./apartamentos.html',
  styleUrl:'./apartamentos.css'
})
export class Apartamentos implements OnInit {
  constructor(private data:DataService){}

  numero='';
  torre='';
  andar='';
  vagas='';
  status='Ocupado';
  pesquisa='';
  mensagem='';
  editando=-1;
  carregando=false;

  lista:Apartamento[]=[];

  async ngOnInit(){
    this.atualizarListaLocal();
    this.carregando=true;
    try{
      await this.data.carregarApartamentos();
      this.atualizarListaLocal();
    }finally{
      this.carregando=false;
    }
  }

  get filtrados(){
    if(this.data.apartamentos.length && this.lista.length !== this.data.apartamentos.length){
      this.atualizarListaLocal();
    }
    const termo=this.pesquisa.trim().toLowerCase();
    if(!termo){
      return this.lista;
    }
    return this.lista.filter(item =>
      item.numero.toLowerCase().includes(termo) ||
      item.torre.toLowerCase().includes(termo) ||
      item.status.toLowerCase().includes(termo)
    );
  }

  async cadastrar(){
    if(this.editando>=0){
      await this.salvar();
      return;
    }

    if(!this.numero || !this.torre || !this.andar || !this.vagas){
      this.mensagem='Preencha todos os campos obrigatorios.';
      return;
    }

    try{
      await this.data.criarApartamento({
        numero:this.numero,
        torre:this.torre,
        andar:this.andar,
        vagas:this.vagas,
        status:this.status
      });
      this.atualizarListaLocal();

      this.mensagem='Apartamento cadastrado com sucesso.';
      this.limpar();
    }catch{
      this.mensagem='Nao foi possivel cadastrar o apartamento agora.';
    }
  }

  editar(indice:number){
    const item=this.lista[indice];
    this.numero=item.numero;
    this.torre=item.torre;
    this.andar=item.andar;
    this.vagas=item.vagas;
    this.status=item.status;
    this.editando=indice;
    this.mensagem='Editando apartamento selecionado.';
  }

  async salvar(){
    if(!this.numero || !this.torre || !this.andar || !this.vagas){
      this.mensagem='Preencha todos os campos obrigatorios.';
      return;
    }

    try{
      await this.data.atualizarApartamento({
        ...(this.lista[this.editando] as any),
        numero:this.numero,
        torre:this.torre,
        andar:this.andar,
        vagas:this.vagas,
        status:this.status
      });
      this.atualizarListaLocal();

      this.editando=-1;
      this.mensagem='Apartamento atualizado com sucesso.';
      this.limpar();
    }catch{
      this.mensagem='Nao foi possivel salvar o apartamento agora.';
    }
  }

  async remover(indice:number){
    try{
      await this.data.removerApartamento(this.lista[indice] as any);
      this.atualizarListaLocal();
      this.cancelarEdicao();
      this.mensagem='Apartamento removido.';
    }catch{
      this.mensagem='Nao foi possivel remover. Verifique se o apartamento esta vinculado a moradores ou movimentacoes.';
    }
  }

  limpar(){
    this.numero='';
    this.torre='';
    this.andar='';
    this.vagas='';
    this.status='Ocupado';
  }

  cancelarEdicao(){
    this.editando=-1;
    this.limpar();
  }

  private atualizarListaLocal(){
    this.lista=[...this.data.apartamentos];
  }
}
