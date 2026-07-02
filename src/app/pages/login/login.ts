import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { DataService } from '../../data.service';

@Component({
  selector:'app-login',
  standalone:true,
  imports:[CommonModule, FormsModule],
  templateUrl:'./login.html',
  styleUrl:'./login.css'
})
export class Login implements OnInit {
  constructor(
    private router:Router,
    private data:DataService
  ){}

  email='';
  senha='';
  nome='';
  mensagem='';
  modoCadastro=false;

  ngOnInit(){
    this.data.sair();
  }

  async entrar(){
    if(!this.email || !this.senha){
      this.mensagem='Preencha e-mail e senha.';
      return;
    }

    if(!await this.data.emailCadastrado(this.email)){
      this.mensagem='E-mail nao cadastrado. Informe seu nome para solicitar um cadastro.';
      this.modoCadastro=true;
      return;
    }

    if(!await this.data.validarLogin(this.email, this.senha)){
      this.mensagem='Senha incorreta.';
      return;
    }

    this.router.navigate([
      '/dashboard'
    ]);
  }

  async cadastrar(){
    if(!this.nome || !this.email || !this.senha){
      this.mensagem='Preencha nome, e-mail e senha.';
      return;
    }

    const cadastrado=await this.data.cadastrarUsuario(this.nome, this.email, this.senha);

    if(!cadastrado){
      this.mensagem='Este e-mail ja esta cadastrado. Use Entrar.';
      this.modoCadastro=false;
      return;
    }

    this.mensagem='';

    this.router.navigate([
      '/dashboard'
    ]);
  }

  alternarModo(){
    this.modoCadastro=!this.modoCadastro;
    this.mensagem='';
  }
}
