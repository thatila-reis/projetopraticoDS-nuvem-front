import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DataService } from '../../data.service';

interface Morador {
  nome: string;
  cpf: string;
  apartamento: string;
  telefone: string;
  email: string;
  status: string;
}

@Component({
  selector: 'app-moradores',
  standalone: true,
  imports: [FormsModule, CommonModule, RouterLink],
  templateUrl: './moradores.html',
  styleUrl: './moradores.css'
})
export class Moradores implements OnInit {
  constructor(public data: DataService) {}

  nome = '';
  cpf = '';
  apartamento = '';
  telefone = '';
  email = '';
  status = 'Ativo';
  pesquisa = '';
  mensagem = '';
  lista: Morador[] = [];
  editando = -1;
  carregando = false;

  async ngOnInit() {
    this.atualizarListaLocal();
    this.carregando = true;
    try {
      await Promise.allSettled([
        this.data.carregarApartamentos(),
        this.data.carregarMoradores()
      ]);
      this.atualizarListaLocal();
    } finally {
      this.carregando = false;
    }
    if (this.data.ehMorador) {
      this.apartamento = this.data.apartamentoAtual;
    }
  }

  get moradoresFiltrados() {
    if (this.data.moradores.length && this.lista.length !== this.data.moradores.length) {
      this.atualizarListaLocal();
    }
    const termo = this.pesquisa.trim().toLowerCase();
    const base = this.data.ehMorador
      ? this.lista.filter(morador => this.data.mesmoApartamento(morador.apartamento))
      : this.lista;

    if (!termo) {
      return base;
    }

    return base.filter(morador =>
      morador.nome.toLowerCase().includes(termo) ||
      morador.apartamento.toLowerCase().includes(termo) ||
      morador.cpf.toLowerCase().includes(termo)
    );
  }

  async cadastrar() {
    if (this.editando >= 0) {
      await this.salvar();
      return;
    }

    if (this.data.ehMorador && !this.data.mesmoApartamento(this.apartamento)) {
      this.mensagem = 'Morador so pode cadastrar pessoas do proprio apartamento.';
      return;
    }

    if (!this.nome || !this.cpf || !this.apartamento || !this.telefone || !this.email) {
      this.mensagem = 'Preencha todos os campos obrigatorios.';
      return;
    }

    if (!this.data.apartamentoCadastrado(this.apartamento)) {
      this.mensagem = 'Selecione um apartamento ja cadastrado.';
      return;
    }

    if (this.data.ehMorador && !this.data.mesmoApartamento(this.apartamento)) {
      this.mensagem = 'Morador so pode alterar pessoas do proprio apartamento.';
      return;
    }

    try {
      await this.data.criarMorador({
        nome: this.nome,
        cpf: this.cpf,
        apartamento: this.apartamento,
        telefone: this.telefone,
        email: this.email,
        status: this.status
      });

      this.atualizarListaLocal();
      this.mensagem = 'Morador cadastrado com sucesso.';
      this.limpar();
    } catch (erro) {
      this.mensagem = 'Nao foi possivel salvar: apartamento nao cadastrado.';
    }
  }

  editar(indice: number) {
    const item = this.lista[indice];
    this.nome = item.nome;
    this.cpf = item.cpf;
    this.apartamento = item.apartamento;
    this.telefone = item.telefone;
    this.email = item.email;
    this.status = item.status;
    this.editando = indice;
    this.mensagem = 'Editando cadastro selecionado.';
  }

  async salvar() {
    if (!this.nome || !this.cpf || !this.apartamento || !this.telefone || !this.email) {
      this.mensagem = 'Preencha todos os campos obrigatorios.';
      return;
    }

    if (!this.data.apartamentoCadastrado(this.apartamento)) {
      this.mensagem = 'Selecione um apartamento ja cadastrado.';
      return;
    }

    try {
      await this.data.atualizarMorador({
        ...(this.lista[this.editando] as any),
        nome: this.nome,
        cpf: this.cpf,
        apartamento: this.apartamento,
        telefone: this.telefone,
        email: this.email,
        status: this.status
      });

      this.atualizarListaLocal();
      this.limpar();
      this.editando = -1;
      this.mensagem = 'Cadastro atualizado com sucesso.';
    } catch (erro) {
      this.mensagem = 'Nao foi possivel salvar: apartamento nao cadastrado.';
    }
  }

  async remover(indice: number) {
    await this.data.removerMorador(this.lista[indice] as any);
    this.atualizarListaLocal();

    if (this.editando === indice) {
      this.editando = -1;
      this.limpar();
    }

    this.mensagem = 'Morador removido.';
  }

  limpar() {
    this.nome = '';
    this.cpf = '';
    this.apartamento = this.data.ehMorador ? this.data.apartamentoAtual : '';
    this.telefone = '';
    this.email = '';
    this.status = 'Ativo';
  }

  cancelarEdicao() {
    this.editando = -1;
    this.limpar();
    this.mensagem = '';
  }

  private atualizarListaLocal() {
    this.lista = [...this.data.moradores];
  }
}
