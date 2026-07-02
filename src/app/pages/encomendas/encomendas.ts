import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DataService } from '../../data.service';

interface Encomenda {
  codigo: string;
  destinatario: string;
  apartamento: string;
  tipo: string;
  recebimento: string;
  status: string;
}

@Component({
  selector:'app-encomendas',
  standalone:true,
  imports:[CommonModule, FormsModule, RouterLink],
  templateUrl:'./encomendas.html',
  styleUrl:'./encomendas.css'
})
export class Encomendas implements OnInit {
  constructor(private data:DataService){}

  codigo='';
  destinatario='';
  apartamento='';
  tipo='Pacote';
  recebimento='';
  status='Na portaria';
  pesquisa='';
  mensagem='';
  editando=-1;
  carregando=false;

  lista:Encomenda[]=[];

  async ngOnInit(){
    this.atualizarListaLocal();
    this.carregando=true;
    try{
      await this.data.carregarEncomendas();
      this.atualizarListaLocal();
    }finally{
      this.carregando=false;
    }
  }

  get filtrados(){
    if(this.data.encomendas.length && this.lista.length !== this.data.encomendas.length){
      this.atualizarListaLocal();
    }
    const termo=this.pesquisa.trim().toLowerCase();
    if(!termo){
      return this.lista;
    }
    return this.lista.filter(item =>
      item.codigo.toLowerCase().includes(termo) ||
      item.destinatario.toLowerCase().includes(termo) ||
      item.apartamento.toLowerCase().includes(termo) ||
      item.status.toLowerCase().includes(termo)
    );
  }

  async cadastrar(){
    if(this.editando>=0){
      this.salvar();
      return;
    }
    if(!this.codigo || !this.destinatario || !this.apartamento || !this.recebimento){
      this.mensagem='Preencha todos os campos obrigatorios.';
      return;
    }
    await this.data.criarEncomenda({
      codigo:this.codigo,
      destinatario:this.destinatario,
      apartamento:this.apartamento,
      tipo:this.tipo,
      recebimento:this.recebimento,
      status:this.status
    });
    this.atualizarListaLocal();
    this.mensagem='Encomenda cadastrada com sucesso.';
    this.limpar();
  }

  editar(indice:number){
    const item=this.lista[indice];
    this.codigo=item.codigo;
    this.destinatario=item.destinatario;
    this.apartamento=item.apartamento;
    this.tipo=item.tipo;
    this.recebimento=item.recebimento;
    this.status=item.status;
    this.editando=indice;
    this.mensagem='Editando encomenda selecionada.';
  }

  async salvar(){
    if(!this.codigo || !this.destinatario || !this.apartamento || !this.recebimento){
      this.mensagem='Preencha todos os campos obrigatorios.';
      return;
    }
    await this.data.atualizarEncomenda({
      ...(this.lista[this.editando] as any),
      codigo:this.codigo,
      destinatario:this.destinatario,
      apartamento:this.apartamento,
      tipo:this.tipo,
      recebimento:this.recebimento,
      status:this.status
    });
    this.atualizarListaLocal();
    this.editando=-1;
    this.mensagem='Encomenda atualizada com sucesso.';
    this.limpar();
  }

  async marcarRetirada(indice:number){
    this.lista[indice].status='Retirada';
    await this.data.atualizarEncomenda(this.lista[indice] as any);
    this.atualizarListaLocal();
    this.mensagem='Encomenda marcada como retirada.';
  }

  async remover(indice:number){
    await this.data.removerEncomenda(this.lista[indice] as any);
    this.atualizarListaLocal();
    this.cancelarEdicao();
    this.mensagem='Encomenda removida.';
  }

  limpar(){
    this.codigo='';
    this.destinatario='';
    this.apartamento='';
    this.tipo='Pacote';
    this.recebimento='';
    this.status='Na portaria';
  }

  cancelarEdicao(){
    this.editando=-1;
    this.limpar();
  }

  private atualizarListaLocal(){
    this.lista=[...this.data.encomendas];
  }
}
