import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DataService } from '../../data.service';

interface Registro {
  data: string;
  tipo: string;
  descricao: string;
  apartamento: string;
  status: string;
}

@Component({
  selector:'app-relatorio',
  standalone:true,
  imports:[CommonModule, FormsModule, RouterLink],
  templateUrl:'./relatorio.html',
  styleUrl:'./relatorio.css'
})
export class Relatorio implements OnInit {
  constructor(
    public data:DataService
  ){}

  filtro='Todos';
  pesquisa='';

  registros:Registro[]=[];

  async ngOnInit(){
    await Promise.allSettled([
      this.data.carregarMovimentacoes(),
      this.data.carregarEncomendas(),
      this.data.carregarAvisos()
    ]);

    const movimentacoes = this.data.ehMorador
      ? this.data.movimentacoesDoApartamentoAtual
      : this.data.movimentacoes;
    const encomendas = this.data.ehMorador
      ? this.data.encomendasDoApartamentoAtual
      : this.data.encomendas;
    const avisos = this.data.avisosVisiveis;

    this.registros=[
      ...movimentacoes.map(item => ({
        data:`${item.data || ''} ${item.horario || ''}`.trim(),
        tipo:item.tipo,
        descricao:`${item.tipo} de ${item.pessoa || 'pessoa'}`,
        apartamento:item.apartamento || '',
        status:item.status || ''
      })),
      ...encomendas.map(item => ({
        data:item.recebimento || '',
        tipo:'Encomenda',
        descricao:`${item.codigo || 'Encomenda'} para ${item.destinatario || 'morador'}`,
        apartamento:item.apartamento || '',
        status:item.status || 'Na portaria'
      })),
      ...avisos.map(item => ({
        data:item.data || '',
        tipo:'Aviso',
        descricao:item.descricao || item.titulo || 'Aviso sem descricao',
        apartamento:item.publico || 'Todos',
        status:item.status || 'Publicado'
      }))
    ];
  }

  get filtrados(){
    const termo=this.pesquisa.trim().toLowerCase();
    return this.registros.filter(item => {
      const filtroOk=this.filtro === 'Todos' || item.tipo === this.filtro;
      const pesquisaOk=!termo ||
        item.descricao.toLowerCase().includes(termo) ||
        item.apartamento.toLowerCase().includes(termo) ||
        item.status.toLowerCase().includes(termo);
      return filtroOk && pesquisaOk;
    });
  }

  get totalEntradas(){
    return this.registros.filter(item => item.tipo === 'Entrada').length;
  }

  get totalEncomendas(){
    return this.registros.filter(item => item.tipo === 'Encomenda').length;
  }

  get totalPendentes(){
    return this.registros.filter(item => item.status === 'Pendente').length;
  }
}
