import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { DataService } from '../../data.service';

interface Pessoa {
  nome: string;
  cpf: string;
  telefone: string;
  email: string;
  apartamento?: string;
  tipo: string;
  status: string;
}

@Component({
  selector:'app-pessoas',
  standalone:true,
  imports:[CommonModule, FormsModule, RouterLink],
  templateUrl:'./pessoas.html',
  styleUrl:'./pessoas.css'
})
export class Pessoas implements OnInit {
  constructor(
    public data:DataService,
    private router:Router
  ){}

  nome='';
  cpf='';
  telefone='';
  email='';
  apartamento='';
  tipo='Morador';
  status='Ativo';
  pesquisa='';
  mensagem='';
  editando=-1;
  salvando=false;
  carregando=false;
  lista:Pessoa[]=[];

  async ngOnInit(){
    this.lista=[...this.data.pessoas];
    this.carregando=true;
    try{
      await this.data.carregarPessoas();
      this.atualizarListaLocal();
    }finally{
      this.carregando=false;
    }
  }

  get filtrados(){
    if(this.data.pessoas.length && this.lista.length !== this.data.pessoas.length){
      this.atualizarListaLocal();
    }
    const base=this.lista.length ? this.lista : this.data.pessoas;
    const termo=this.pesquisa.trim().toLowerCase();
    if(!termo){
      return base;
    }
    return base.filter(item =>
      item.nome.toLowerCase().includes(termo) ||
      item.cpf.toLowerCase().includes(termo) ||
      item.tipo.toLowerCase().includes(termo) ||
      item.status.toLowerCase().includes(termo)
    );
  }

  async cadastrar(){
    if(this.salvando){
      return;
    }
    if(this.editando>=0){
      await this.salvar();
      return;
    }
    if(!this.nome || !this.cpf || !this.telefone || !this.email){
      this.mensagem='Preencha todos os campos obrigatorios.';
      return;
    }
    if(!this.data.podeCadastrarTipo(this.tipo)){
      this.mensagem='Seu perfil nao permite cadastrar este tipo de pessoa.';
      return;
    }
    this.salvando=true;
    try{
      await this.data.criarPessoa({
        nome:this.nome,
        cpf:this.cpf,
        telefone:this.telefone,
        email:this.email,
        apartamento:this.apartamento,
        tipo:this.tipo,
        status:this.status
      });
      this.atualizarListaLocal();
      const tipoCriado=this.tipo;
      this.mensagem='Pessoa cadastrada com sucesso.';
      this.limpar();
      await this.irParaAbaDoTipo(tipoCriado);
    }catch{
      this.mensagem='Nao foi possivel cadastrar agora. Confira o backend e tente novamente.';
    }finally{
      this.salvando=false;
    }
  }

  editar(indice:number){
    this.atualizarListaLocal();
    const item=this.lista[indice];
    this.nome=item.nome;
    this.cpf=item.cpf;
    this.telefone=item.telefone;
    this.email=item.email;
    this.apartamento=item.apartamento || '';
    this.tipo=item.tipo;
    this.status=item.status;
    this.editando=indice;
    this.mensagem='Editando pessoa selecionada.';
  }

  async salvar(){
    if(this.salvando){
      return;
    }
    if(!this.nome || !this.cpf || !this.telefone || !this.email){
      this.mensagem='Preencha todos os campos obrigatorios.';
      return;
    }
    if(!this.data.podeCadastrarTipo(this.tipo)){
      this.mensagem='Seu perfil nao permite alterar para este tipo de pessoa.';
      return;
    }
    this.salvando=true;
    try{
      await this.data.atualizarPessoa({
        ...(this.lista[this.editando] as any),
        nome:this.nome,
        cpf:this.cpf,
        telefone:this.telefone,
        email:this.email,
        apartamento:this.apartamento,
        tipo:this.tipo,
        status:this.status
      });
      this.atualizarListaLocal();
      this.editando=-1;
      this.mensagem='Pessoa atualizada com sucesso.';
      this.limpar();
    }catch{
      this.mensagem='Nao foi possivel salvar agora. Confira o backend e tente novamente.';
    }finally{
      this.salvando=false;
    }
  }

  async remover(indice:number){
    await this.data.removerPessoa(this.lista[indice] as any);
    this.atualizarListaLocal();
    this.cancelarEdicao();
    this.mensagem='Pessoa removida.';
  }

  async transformarSindico(indice:number){
    if(!this.data.ehSindico){
      this.mensagem='Somente o sindico pode transformar outra pessoa em sindico.';
      return;
    }
    await this.data.transformarEmSindico(this.lista[indice] as any);
    this.atualizarListaLocal();
    this.mensagem='Pessoa transformada em sindico.';
  }

  limpar(){
    this.nome='';
    this.cpf='';
    this.telefone='';
    this.email='';
    this.apartamento='';
    this.tipo='Morador';
    this.status='Ativo';
  }

  cancelarEdicao(){
    this.editando=-1;
    this.limpar();
  }

  private async irParaAbaDoTipo(tipo:string){
    const rotas:Record<string,string>={
      Morador:'/moradores',
      Visitante:'/visitantes',
      Porteiro:'/porteiros',
      Sindico:'/pessoas'
    };
    const rota=rotas[tipo];
    if(rota && rota !== '/pessoas'){
      await this.router.navigate([rota]);
    }
  }

  private atualizarListaLocal(){
    this.lista=[...this.data.pessoas];
  }
}
