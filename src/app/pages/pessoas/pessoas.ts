import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { DataService } from '../../data.service';

interface Pessoa {
  __id?: number;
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
  pessoaEditando?: Pessoa;
  salvando=false;
  carregando=false;
  lista:Pessoa[]=[];

  ngOnInit(){
    this.lista=[...this.data.pessoas];
    this.carregando=true;
    let finalizado=false;
    setTimeout(() => {
      if(finalizado){
        return;
      }
      this.atualizarListaLocal();
      this.carregando=false;
      this.mensagem=this.lista.length ? '' : 'Nao foi possivel carregar todos os registros agora.';
    }, 8000);

    this.data.carregarPessoas().then(() => {
      this.atualizarListaLocal();
    }).catch(() => {
      this.mensagem='Nao foi possivel carregar todos os registros agora.';
    }).finally(() => {
      finalizado=true;
      this.carregando=false;
    });
    void this.data.carregarMoradores().catch(() => []);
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

  editar(item:Pessoa){
    this.atualizarListaLocal();
    const registro=this.localizarRegistro(item);
    if(!registro){
      this.mensagem='Registro nao encontrado. Atualize a lista e tente novamente.';
      return;
    }
    this.nome=registro.nome;
    this.cpf=registro.cpf;
    this.telefone=registro.telefone;
    this.email=registro.email;
    this.apartamento=registro.apartamento || this.apartamentoDaPessoa(registro);
    this.tipo=registro.tipo;
    this.status=registro.status;
    this.pessoaEditando=registro;
    this.editando=this.lista.indexOf(registro);
    this.mensagem='Editando pessoa selecionada.';
  }

  salvar(){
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
    const registro=this.pessoaEditando ? this.localizarRegistro(this.pessoaEditando) : this.lista[this.editando];
    if(!registro){
      this.mensagem='Registro nao encontrado. Cancele a edicao e tente novamente.';
      return;
    }

    const pessoaAtualizada={
      ...(registro as any),
      nome:this.nome,
      cpf:this.cpf,
      telefone:this.telefone,
      email:this.email,
      apartamento:this.apartamento,
      tipo:this.tipo,
      status:this.status
    };

    this.salvando=true;
    this.aplicarPessoaLocal(pessoaAtualizada);
    this.atualizarListaLocal();
    this.cancelarEdicao();
    this.mensagem='Alteracao salva.';
    this.salvando=false;

    void this.data.atualizarPessoa(pessoaAtualizada)
      .then(() => this.atualizarListaLocal())
      .catch(() => {
        this.mensagem='Nao foi possivel salvar no backend agora. Tente novamente.';
      });
  }

  async remover(item:Pessoa){
    const registro=this.localizarRegistro(item);
    if(!registro){
      this.mensagem='Registro nao encontrado. Atualize a lista e tente novamente.';
      return;
    }
    await this.data.removerPessoa(registro as any);
    this.atualizarListaLocal();
    this.cancelarEdicao();
    this.mensagem='Pessoa removida.';
  }

  transformarSindico(item:Pessoa){
    if(!this.data.ehSindico){
      this.mensagem='Somente o sindico pode transformar outra pessoa em sindico.';
      return;
    }
    if(this.salvando){
      return;
    }
    const registro=this.localizarRegistro(item);
    if(!registro){
      this.mensagem='Registro nao encontrado. Atualize a lista e tente novamente.';
      return;
    }
    const pessoaAtualizada={
      ...(registro as any),
      tipo:'Sindico'
    };
    this.salvando=true;
    this.aplicarPessoaLocal(pessoaAtualizada);
    this.atualizarListaLocal();
    this.cancelarEdicao();
    this.mensagem='Pessoa transformada em sindico.';
    this.salvando=false;

    void this.data.transformarEmSindico(registro as any)
      .then(() => this.atualizarListaLocal())
      .catch(() => {
        this.mensagem='Nao foi possivel transformar em sindico no backend agora. Tente novamente.';
      });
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
    this.pessoaEditando=undefined;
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

  private aplicarPessoaLocal(pessoa:Pessoa){
    const id=pessoa.__id;
    const atualizar=(lista:any[]) => {
      const indice=lista.findIndex(item =>
        (id && item.__id === id) ||
        (item.nome === pessoa.nome && item.cpf === pessoa.cpf)
      );
      if(indice>=0){
        lista[indice]={...lista[indice], ...pessoa};
      }
    };
    atualizar(this.data.pessoas);
    atualizar(this.lista);
  }

  private localizarRegistro(item:Pessoa){
    return this.lista.find(registro =>
      (item.__id && registro.__id === item.__id) ||
      (registro.nome === item.nome && registro.cpf === item.cpf)
    );
  }

  private apartamentoDaPessoa(pessoa:Pessoa){
    const id=pessoa.__id;
    const nome=pessoa.nome.trim().toLowerCase();
    const morador=this.data.moradores.find(item =>
      (id && item.__pessoaId === id) ||
      item.nome.trim().toLowerCase() === nome
    );
    return morador?.apartamento || '';
  }

  private async comLimiteDeTempo<T>(acao:Promise<T>, tempoMs=10000){
    let timeoutId:ReturnType<typeof setTimeout>|undefined;
    try{
      const resultado=await Promise.race([
        acao.then(() => true).catch(() => {
          throw new Error('operacao-falhou');
        }),
        new Promise<boolean>(resolve => {
          timeoutId=setTimeout(() => resolve(false), tempoMs);
        })
      ]);
      return resultado;
    }finally{
      if(timeoutId){
        clearTimeout(timeoutId);
      }
    }
  }
}
