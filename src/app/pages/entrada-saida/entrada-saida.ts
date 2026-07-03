import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DataService } from '../../data.service';

interface Movimentacao {
  __id?: number;
  pessoa: string;
  tipo: string;
  categoria: string;
  apartamento: string;
  data: string;
  horario: string;
  status: string;
}

@Component({
  selector: 'app-entrada-saida',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './entrada-saida.html',
  styleUrl: './entrada-saida.css'
})
export class EntradaSaida implements OnInit {
  constructor(private data: DataService) {}

  pessoa = '';
  tipo = 'Entrada';
  categoria = 'Morador';
  apartamento = '';
  dataRegistro = '';
  horario = '';
  status = 'Dentro do condominio';
  pesquisa = '';
  mensagem = '';
  editando = -1;
  salvando = false;
  carregando = false;
  lista: Movimentacao[] = [];

  async ngOnInit() {
    this.atualizarListaLocal();
    this.carregando = true;
    try {
      await this.data.carregarMovimentacoes();
      this.atualizarListaLocal();
    } finally {
      this.carregando = false;
    }
    if (this.data.ehMorador) {
      this.apartamento = this.data.apartamentoAtual;
    }
  }

  get filtrados() {
    if (this.data.movimentacoes.length && this.lista.length !== this.data.movimentacoes.length) {
      this.atualizarListaLocal();
    }
    const termo = this.pesquisa.trim().toLowerCase();
    const base = this.data.ehMorador
      ? this.lista.filter(item => this.data.mesmoApartamento(item.apartamento))
      : this.lista;

    if (!termo) {
      return base;
    }
    return base.filter(item =>
      item.pessoa.toLowerCase().includes(termo) ||
      item.tipo.toLowerCase().includes(termo) ||
      item.apartamento.toLowerCase().includes(termo) ||
      item.status.toLowerCase().includes(termo)
    );
  }

  async cadastrar() {
    if (this.salvando) {
      return;
    }
    if (this.editando >= 0) {
      await this.salvar();
      return;
    }
    if (!this.pessoa || !this.apartamento || !this.dataRegistro || !this.horario) {
      this.mensagem = 'Preencha todos os campos obrigatorios.';
      return;
    }
    if (this.data.ehMorador && !this.data.mesmoApartamento(this.apartamento)) {
      this.mensagem = 'Morador so pode registrar movimentacoes do proprio apartamento.';
      return;
    }
    if (this.categoria === 'Visitante' && !await this.data.pessoaCadastradaComo(this.pessoa, 'Visitante')) {
      this.mensagem = 'Cadastre o visitante na aba Visitantes antes de registrar entrada ou saida.';
      return;
    }
    const nova = {
      pessoa: this.pessoa,
      tipo: this.tipo,
      categoria: this.categoria,
      apartamento: this.apartamento,
      data: this.dataRegistro,
      horario: this.horario,
      status: this.status
    };
    this.lista = [nova, ...this.lista];
    this.data.movimentacoes = [nova, ...this.data.movimentacoes];
    this.mensagem = 'Movimentacao cadastrada com sucesso.';
    this.limpar();
    this.salvando = false;
    void this.data.criarMovimentacao(nova).then(() => this.atualizarListaLocal()).catch(() => {
      this.mensagem = 'Nao foi possivel sincronizar a movimentacao com o backend agora.';
    });
  }

  editar(indice: number) {
    const item = this.lista[indice];
    this.pessoa = item.pessoa;
    this.tipo = item.tipo;
    this.categoria = item.categoria;
    this.apartamento = item.apartamento;
    this.dataRegistro = item.data;
    this.horario = item.horario;
    this.status = item.status;
    this.editando = indice;
    this.mensagem = 'Editando movimentacao selecionada.';
  }

  async salvar() {
    if (this.salvando) {
      return;
    }
    if (!this.pessoa || !this.apartamento || !this.dataRegistro || !this.horario) {
      this.mensagem = 'Preencha todos os campos obrigatorios.';
      return;
    }
    if (this.data.ehMorador && !this.data.mesmoApartamento(this.apartamento)) {
      this.mensagem = 'Morador so pode alterar movimentacoes do proprio apartamento.';
      return;
    }
    if (this.categoria === 'Visitante' && !await this.data.pessoaCadastradaComo(this.pessoa, 'Visitante')) {
      this.mensagem = 'Cadastre o visitante na aba Visitantes antes de registrar entrada ou saida.';
      return;
    }
    this.salvando = true;
    try {
      const atualizada = {
        ...(this.lista[this.editando] as any),
        pessoa: this.pessoa,
        tipo: this.tipo,
        categoria: this.categoria,
        apartamento: this.apartamento,
        data: this.dataRegistro,
        horario: this.horario,
        status: this.status
      };
      this.aplicarLocal(atualizada, this.editando);
      this.editando = -1;
      this.mensagem = 'Movimentacao atualizada com sucesso.';
      this.limpar();
      void this.data.atualizarMovimentacao(atualizada).then(() => this.atualizarListaLocal()).catch(() => {
        this.mensagem = 'Nao foi possivel sincronizar a movimentacao com o backend agora.';
      });
    } catch {
      this.mensagem = 'Nao foi possivel salvar a movimentacao agora.';
    } finally {
      this.salvando = false;
    }
  }

  async registrarSaida(indice: number) {
    this.lista[indice].tipo = 'Saida';
    this.lista[indice].status = 'Saiu';
    this.aplicarLocal(this.lista[indice], indice);
    this.mensagem = 'Saida registrada.';
    void this.data.atualizarMovimentacao(this.lista[indice] as any).then(() => this.atualizarListaLocal()).catch(() => {
      this.mensagem = 'Nao foi possivel sincronizar a saida com o backend agora.';
    });
  }

  async remover(indice: number) {
    await this.data.removerMovimentacao(this.lista[indice] as any);
    this.atualizarListaLocal();
    this.cancelarEdicao();
    this.mensagem = 'Movimentacao removida.';
  }

  limpar() {
    this.pessoa = '';
    this.tipo = 'Entrada';
    this.categoria = 'Morador';
    this.apartamento = this.data.ehMorador ? this.data.apartamentoAtual : '';
    this.dataRegistro = '';
    this.horario = '';
    this.status = 'Dentro do condominio';
  }

  cancelarEdicao() {
    this.editando = -1;
    this.limpar();
  }

  private atualizarListaLocal() {
    this.lista = [...this.data.movimentacoes];
  }

  private aplicarLocal(item: Movimentacao, indice: number) {
    this.lista[indice] = { ...this.lista[indice], ...item };
    const id = item.__id;
    const indiceData = this.data.movimentacoes.findIndex(registro =>
      (id && registro.__id === id) ||
      (registro.pessoa === item.pessoa && registro.apartamento === item.apartamento && registro.data === item.data && registro.horario === item.horario)
    );
    if (indiceData >= 0) {
      this.data.movimentacoes[indiceData] = { ...this.data.movimentacoes[indiceData], ...item };
    }
  }
}
